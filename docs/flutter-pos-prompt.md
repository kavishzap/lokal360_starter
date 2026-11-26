# Prompt for the Flutter POS app

Paste this to the agent building the tablet POS. The POS and the Lokal360 back office share one Supabase project. Do not invent a second product list, a second invoice series, or a sign-up flow.

## What to build

A Flutter POS for an Android tablet in a cold-storage shop. The cashier signs in, rings products, takes cash or card, prints a thermal receipt, and opens the cash drawer. A barcode scanner is plugged into the tablet and adds the matching product to the sale.

App name on the launcher and the login screen: **Lokal360 POS**. After login, the header shows the company name from `public.company.name`.

There is no register screen. Staff already exist in the back office. Login is email and password against the same Supabase Auth project. A profile row in `public.profiles` must match `auth.uid()`. If it does not, show “This account cannot use the till” and sign out. Do not create profiles from the POS.

## Screens

Four destinations, in this order, in a side rail on a landscape tablet and a bottom bar on a narrow phone:

1. Dashboard
2. Sales
3. Products
4. Settings

### Login

- Email and password. No name, no sign-up, no forgot-password flow.
- A “Stay signed in” switch, on by default.
- When it is on, save the email and the signed-in Supabase session so the tablet opens straight onto the dashboard next time. Use `shared_preferences` for the email, the stay-signed-in flag, and the other settings below. Keep the Supabase session with the Supabase Flutter client’s persisted session. Do not write the password into SharedPreferences.
- When “Stay signed in” is off, clear the saved email and the session on logout.
- Wrong password: “Invalid email or password.”

### Dashboard

A till home, not a report builder.

- Today’s paid POS sales: count and total including VAT. Count `public.invoices` where `source = 'sale'`, `status` is `paid` or `issued`, and `invoice_date` is today. Leave out `void` and leave out customer invoices (`source = 'invoice'`).
- A large **Open cash drawer** button. It sends the drawer kick through the connected printer and does not print a receipt and does not create a sale.
- Printer status: connected or not, and the paper width.
- Scanner status: waiting for a scan, or the last barcode that did not match a product.
- The last few POS sales: number, time, total. Tap one to reprint that receipt.
- A primary **New sale** button that opens Sales with an empty cart.

### Sales

This is the till.

- Search products by name. A hardware barcode scan also adds the product. See Barcode scanner below.
- The cart shows name, quantity, price, and line total.
- `products.sold_by = 'piece'`: quantity is pieces, price is per piece. Stepper changes the count.
- `products.sold_by = 'weight'`: the cashier enters grams, the price on the product is per kilogram. Store kilograms on the invoice line: grams ÷ 1000, rounded to 3 decimals. 450 g at Rs 280/kg is quantity `0.450` and unit price `280`, line net `126`. Do not store grams in `quantity`.
- Customer name is optional. Blank becomes `Cash sale`.
- Payment is Cash or Card. Card is stored as method `bank`.
- Cash shows amount tendered and change. Card asks for an optional reference.
- **Charge** saves the sale, prints the receipt when auto-print is on, and kicks the drawer when the method is cash and “Open drawer on cash sale” is on.
- **Void** is only for a sale that already has an `INV-` number. Set `status` to `void`. Do not delete the invoice, its lines, or its payments. Do not reuse the number.
- A cart that has not been charged can be cleared. That is not a void.

### Products

Read-only catalog from `public.products`. The back office is where products are created and priced.

- List name, selling price, sold by (piece or weight), and barcode.
- Search by name or barcode.
- Empty barcode is allowed. Two products must not share the same non-blank barcode; the database already enforces that.
- Do not insert or edit products from the POS.

### Settings

Persist every control below in SharedPreferences except the company VAT fields, which are read from `public.company` and are not editable here.

**Appearance.** Three choices, default Light:

- Light: background `#f8fafc`, card `#ffffff`, text `#0f172a`, primary `#2563eb`, border `#e2e8f0`, muted text `#64748b`.
- Dark: background `#0b1220`, card `#111827`, text `#f8fafc`, primary `#3b82f6`, border `#1e293b`, muted text `#94a3b8`.
- Black: background `#000000`, card `#0a0a0a`, text `#fafafa`, primary `#3b82f6`, border `#1c1c1c`, muted text `#a3a3a3`.

Use these exact colours. Cards use a 12px radius. Primary buttons are blue with white text.

**Printer.** A thermal ESC/POS printer. The cash drawer is plugged into that printer, not into the tablet.

- Connection: Bluetooth, USB, or network (IP and port, default port 9100). Remember the last device or address.
- Paper width: **80 mm** or **44 mm**. 80 mm prints about 48 characters on a line. 44 mm prints about 24. Wrap names. Do not assume 58 mm.
- **Test print.** Print a short sample: company name, “TEST PRINT”, one sample line, the VAT line the shop would use, and the footer. Do not create an invoice and do not call `next_invoice_number`.
- **Test drawer.** Send only the cash-drawer pulse. Confirm before sending so a test does not open the drawer by surprise.
- Footer text: a multiline note printed at the bottom of every real receipt. Default empty.
- Auto-print after a charged sale. Default on.
- Open drawer on cash sale. Default on. Card sales do not open the drawer.
- Drawer pin: 2 or 5. Default pin 2. Pulse is the ESC/POS command `1B 70` then the pin byte (`00` for pin 2, `01` for pin 5), then `19 FA`.

**Barcode scanner.** The scanner is a USB or Bluetooth device paired to the tablet. It types the barcode as a keyboard and ends with Enter. It is not a camera.

- Enable scanner. Default on.
- On the Sales screen, collect characters that arrive faster than a person types (gap under 50 ms) and accept the code when Enter arrives. Do not steal slow keyboard input from the search box.
- Look up `products.barcode` with the scanned text, trimmed. One match adds one piece, or focuses the grams field for a weight product. No match shows “No product for this barcode” and does not add a line.
- A scan works on the Sales screen even when the search field is not focused.
- Remember the last unknown barcode so the cashier can see it on the dashboard.

**Shop, read only.** Show company name, VAT registered yes or no, and VAT inclusive or VAT exclusive. These come from the back office. The POS must not write `company`.

## Receipt

Print only after the invoice number exists.

- Shop name, address, phone.
- VAT number only when `company.vat_registered` is true. Do not print a stored number when the switch is off.
- `INV-n`, date, and time.
- Each line: name, quantity, and amount. Pieces show the count. Weight shows grams on the receipt (the stored quantity × 1000) and the per-kg price.
- When VAT is off: no VAT column and no VAT total. The total is the sum of the line amounts.
- When VAT is exclusive: show net, VAT at 15%, and total. Total is net plus VAT.
- When VAT is inclusive: the line prices are what the customer pays. Show “Includes VAT” and the VAT amount taken out of the total. The amount due equals the prices on screen.
- Payment method and change, for cash.
- The footer text from settings.
- Cut the paper.

A reprint prints the same number. It does not call `next_invoice_number` again.

## Money and VAT

Read `public.company` once at login and again when Sales opens.

- `vat_registered = false`: every line `vat_rate` is `0`. Do not add VAT. The price the cashier sees is the amount due.
- `vat_registered = true` and `vat_pricing = 'exclusive'`: the product selling price is before VAT. A 15% line stores that price as `unit_price`. VAT is added on top. Rs 100 becomes Rs 115.
- `vat_registered = true` and `vat_pricing = 'inclusive'`: the selling price is what the customer pays. Before insert, convert each line to an exclusive unit price: `unit_price = round(typed price / 1.15, 2)` when `vat_rate` is 15. Store that exclusive price. Rs 115 inclusive stores unit price `100`, VAT `15`, gross `115`. A line marked no VAT stores the typed price and rate `0`.
- Allowed rates are only `0` and `15`.

The back office already posts the ledger. The POS writes invoices only.

## Database

Same Supabase project as the back office. Do not run `supabase/schema.sql`. The tables already exist.

Before inserting a finished sale, call once:

```text
supabase.rpc('next_invoice_number')
```

The result is text such as `INV-12`. Store it on `invoices.number`. A retry of the same sale reuses that number. Never call the function twice for one sale. Never update `document_sequences`. Never mint `ORD-` numbers.

Insert `public.invoices`:

| Column | Value |
| --- | --- |
| `id` | new uuid |
| `number` | the value from `next_invoice_number` |
| `source` | `sale` |
| `customer_id` | null |
| `customer_name` | typed name, or `Cash sale` |
| `customer_phone` | `''` |
| `bill_to` | `''` |
| `invoice_date` | today `YYYY-MM-DD` |
| `due_date` | the same date |
| `status` | `paid` |
| `notes` | `''` |
| `journal_entry_id` | null |
| `created_at`, `updated_at` | now |

Insert one `public.invoice_lines` row per cart line:

| Column | Value |
| --- | --- |
| `id` | new uuid |
| `invoice_id` | the invoice id |
| `description` | product name |
| `menu_item_id` | null |
| `product_id` | `products.id` |
| `quantity` | pieces, or kilograms to 3 decimals |
| `unit_price` | exclusive unit price, per piece or per kg |
| `vat_rate` | `0` or `15` |

Insert one `public.invoice_payments` row:

| Column | Value |
| --- | --- |
| `id` | new uuid |
| `invoice_id` | the invoice id |
| `paid_on` | the sale date |
| `amount` | the gross total the customer paid |
| `method` | `cash` or `bank` |
| `reference` | card reference, or `''` |
| `journal_entry_id` | null |

If `product_id` is rejected because that column is not on `invoice_lines`, insert the line without `product_id`. Do not add the column from the POS.

## Do not

- Do not add a register, a user admin, or a password reset.
- Do not write `orders`, `journal_entries`, or `company`.
- Do not print a receipt that has no `INV-` number.
- Do not delete a charged sale. Void it.
- Do not store the password in SharedPreferences.
- Do not use the tablet camera as the barcode scanner.
- Do not open the cash drawer from a card sale.
