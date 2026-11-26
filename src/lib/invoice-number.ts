import { isSupabaseConfigured, getSupabase } from "@/lib/supabase/client";

/** Next INV number from the documents already on this device. The first one is INV-1. */
export function localInvoiceNumber(numbers: string[]) {
  const max = numbers.reduce((current, value) => {
    const match = String(value ?? "").match(/(\d+)$/);
    return Math.max(current, match ? Number(match[1]) : 0);
  }, 0);
  return `INV-${max + 1}`;
}

/**
 * Reserve the next MRA invoice number.
 * With Supabase this is one database transaction, shared with the till.
 * Without Supabase it uses the invoices already loaded.
 */
export async function allocateInvoiceNumber(numbers: string[]) {
  if (!isSupabaseConfigured()) {
    return { ok: true as const, number: localInvoiceNumber(numbers) };
  }
  const { data, error } = await getSupabase().rpc("next_invoice_number");
  if (error || typeof data !== "string" || !data.trim()) {
    return {
      ok: false as const,
      error:
        "The shared invoice number could not be reserved. Run the invoice numbering SQL once in Supabase, then try again.",
    };
  }
  return { ok: true as const, number: data.trim() };
}
