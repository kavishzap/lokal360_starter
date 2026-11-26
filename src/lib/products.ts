import { formatMUR } from "@/lib/format";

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
