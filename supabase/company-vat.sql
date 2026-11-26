-- Run this once. Do not run schema.sql again.
-- Adds the VAT registration switch and whether prices include VAT.

alter table public.company
  add column if not exists vat_registered boolean not null default false;

alter table public.company
  add column if not exists vat_pricing text not null default 'exclusive';

alter table public.company drop constraint if exists company_vat_pricing_check;

alter table public.company
  add constraint company_vat_pricing_check
  check (vat_pricing in ('inclusive', 'exclusive'));

-- A business that already has a VAT number starts as VAT registered.
update public.company
set vat_registered = true
where btrim(coalesce(vat_number, '')) <> '';
