import { formatMUR } from "@/lib/format";
import type { SoldBy } from "@/types";

export function soldByOf(value: unknown): SoldBy {
  return value === "weight" ? "weight" : "piece";
}

/** Pieces stay as typed. Grams are stored as kilograms so quantity times the kg price is the line total. */
export function billingQuantity(soldBy: SoldBy, typed: number) {
  const amount = Number.isFinite(typed) ? typed : 0;
  if (soldBy === "weight") return Number((amount / 1000).toFixed(3));
  return amount;
}

export function typedQuantity(soldBy: SoldBy, stored: number) {
  const amount = Number.isFinite(stored) ? stored : 0;
  if (soldBy === "weight") return Number((amount * 1000).toFixed(3));
  return amount;
}

export function formatLineQuantity(soldBy: SoldBy | undefined, storedQuantity: number) {
  if (soldBy === "weight") return `${typedQuantity("weight", storedQuantity)} g`;
  return String(storedQuantity);
}

export function formatLinePrice(soldBy: SoldBy | undefined, unitPrice: number) {
  if (soldBy === "weight") return `${formatMUR(unitPrice)} / kg`;
  return formatMUR(unitPrice);
}

export function lineSoldBy(
  products: { id: string; name: string; soldBy?: SoldBy }[],
  line: { productId?: string | null; description: string }
): SoldBy {
  const product =
    products.find((row) => line.productId && row.id === line.productId) ??
    products.find((row) => row.name === line.description);
  return product?.soldBy === "weight" ? "weight" : "piece";
}

export function profitMargin(sellingPrice: number, buyingPrice: number) {
  const selling = Number.isFinite(sellingPrice) ? sellingPrice : 0;
  const buying = Number.isFinite(buyingPrice) ? buyingPrice : 0;
  const amount = Number((selling - buying).toFixed(2));
  const percent = selling > 0 ? Number(((amount / selling) * 100).toFixed(2)) : null;
  return { amount, percent };
}

export function formatProfitMargin(sellingPrice: number, buyingPrice: number) {
  const { amount, percent } = profitMargin(sellingPrice, buyingPrice);
  const money = formatMUR(amount);
  if (percent === null) return money;
  return `${money} (${percent.toLocaleString("en-MU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%)`;
}

export function nextBarcode(existing: string[]) {
  const taken = new Set(existing);
  let code = "";
  do {
    const stamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 100000)
      .toString()
      .padStart(5, "0");
    code = `${stamp}${random}`;
  } while (taken.has(code));
  return code;
}
