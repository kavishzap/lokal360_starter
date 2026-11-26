# Prompt for the EPOS repo

Paste this to the agent working on the till app. The back office and the till use the same Supabase project. Do not invent a second number series.

## What to build

A till sale and a back-office invoice are the same MRA document. They share one number series: `INV-1`, `INV-2`, `INV-3`. The number is reserved in the database, not calculated on the device.

The till writes rows into `public.invoices`, `public.invoice_lines`, and `public.invoice_payments`. It does not write `orders` and it does not mint `ORD-` numbers.

## Number

Before inserting a finished sale, call this once:

```ts
const { data, error } = await supabase.rpc("next_invoice_number");
```

`data` is the text `INV-12`. Store it on `invoices.number`.

Rules:

- Call the function only when the sale is final, and only once for that sale. A retry must reuse the number you already received, not call the function again.
- Never update `document_sequences` yourself.
- Never reuse a number. A voided sale keeps its number and its row. Set `status` to `void`. Do not delete the invoice, its lines, or its payments.
- Do not create drafts on the till. Every saved sale has a number.

## Invoice row

Insert into `public.invoices`:

| Column | Value |
| --- | --- |
| `id` | new uuid |
| `number` | the value returned by `next_invoice_number` |
| `source` | `sale` |
| `customer_id` | null |
| `customer_name` | the name entered, or `Cash sale` when the customer is blank |
| `customer_phone` | phone or `''` |
| `bill_to` | `''` |
| `invoice_date` | the sale date `YYYY-MM-DD` |
| `due_date` | the same date |
| `status` | `paid` when the payment covers the total, otherwise `issued` |
| `notes` | optional note or `''` |
| `journal_entry_id` | null. The back office posts the ledger. |
| `created_at`, `updated_at` | now |

## Lines

One row in `public.invoice_lines` per product:

| Column | Value |
| --- | --- |
| `id` | new uuid |
| `invoice_id` | the invoice id |
| `description` | the product name |
| `menu_item_id` | null |
| `product_id` | `products.id` |
| `quantity` | pieces as typed. Weight is kilograms: grams ÷ 1000, rounded to 3 decimals. 450 g is `0.450`. |
| `unit_price` | price per piece, or price per kg for a weight product |
| `vat_rate` | `0` or `15` only |

Line net is `quantity * unit_price`. VAT is that net times `vat_rate / 100`. The total is net plus VAT.

Read `products.sold_by`. `piece` means the quantity is pieces and the price is per piece. `weight` means the cashier types grams and the price is per kilogram. Do not store grams in `quantity`.

## Payment

Insert one `public.invoice_payments` row for the money taken:

| Column | Value |
| --- | --- |
| `id` | new uuid |
| `invoice_id` | the invoice id |
| `paid_on` | the sale date |
| `amount` | the gross total |
| `method` | `cash` or `bank` |
| `reference` | `''` unless there is a card or transfer reference |
| `journal_entry_id` | null |

If the amount equals the gross total, `invoices.status` is `paid`.

## Editing and voiding

- A sale that is still on the same device and not yet given a number can be discarded.
- After `next_invoice_number` has been called, do not delete the row. Void it: `status = 'void'`.
- Do not change `number` after it is saved.
- Do not change lines of a sale the back office has already loaded into its ledger. Prefer void, then ring a new sale.

## What the back office already does

- Customer invoices use the same function when they are issued. A draft has `number` null and `source` `invoice`, so it does not consume a number.
- The Sales screen lists `source = 'sale'`. The Invoicing screen lists `source = 'invoice'`.
- Profit and loss counts each document once. Till sales are the sales figure. Customer invoices are the invoice figure. Old `ORD-` tickets stay in `orders` and are not renumbered.
- If the office saves while the till has just inserted a sale the office has not loaded, the office keeps that `source = 'sale'` row. Still reload the till list after saving so the cashier sees the latest numbers.

## Do not

- Do not run `supabase/schema.sql`. The database already exists.
- Do not add another sequence table or another prefix.
- Do not copy a sale into `orders`.
- Do not write `journal_entries` from the till.
