-- Run this once on the existing database. Do not run schema.sql again.
-- It lets the back office and the till share one INV-1, INV-2, INV-3 series.

alter table public.invoices alter column number drop not null;

alter table public.invoices
  add column if not exists source text not null default 'invoice'
  check (source in ('sale', 'invoice'));

create table if not exists public.document_sequences (
  name text primary key,
  last_number integer not null
);

insert into public.document_sequences (name, last_number)
select 'invoice', coalesce(max((regexp_match(number, '(\d+)$'))[1]::integer), 0)
from public.invoices
where number is not null and btrim(number) <> ''
on conflict (name) do update
set last_number = greatest(public.document_sequences.last_number, excluded.last_number);

create or replace function public.next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  insert into public.document_sequences (name, last_number)
  values ('invoice', 0)
  on conflict (name) do nothing;

  update public.document_sequences
  set last_number = last_number + 1
  where name = 'invoice'
  returning last_number into n;

  return 'INV-' || n::text;
end;
$$;

revoke all on function public.next_invoice_number() from public;
grant execute on function public.next_invoice_number() to authenticated;

alter table public.document_sequences enable row level security;
grant select, insert, update, delete on public.document_sequences to authenticated;
drop policy if exists document_sequences_admin_all on public.document_sequences;
create policy document_sequences_admin_all on public.document_sequences
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
