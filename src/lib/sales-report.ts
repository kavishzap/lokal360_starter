import { invoiceLineNet, invoiceTotals, money } from "@/lib/accounting";
import { orderTotal } from "@/lib/orders";
import { formatLineQuantity, lineSoldBy } from "@/lib/products";
import { inDateRange } from "@/lib/reports";
import type { Invoice, Order, Product } from "@/types";

export type SalesDocument = {
  id: string;
  date: string;
  number: string;
  kind: "Sale" | "Invoice";
  customer: string;
  details: string;
  net: number;
  vat: number;
  total: number;
  status: string;
};

export type SalesProductRow = {
  name: string;
  qty: number;
  amount: number;
  weight: boolean;
};

type Input = {
  orders: Order[];
  invoices: Invoice[];
  products: Product[];
  from: string;
  to: string;
};

function lineLabel(
  products: Product[],
  item: { productId?: string | null; name: string; quantity: number }
) {
  const soldBy = lineSoldBy(products, { productId: item.productId, description: item.name });
  return `${formatLineQuantity(soldBy, item.quantity)} ${item.name}`;
}

const STATUS_LABEL: Record<string, string> = {
  void: "Void",
  paid: "Paid",
  issued: "Issued",
  partial: "Partly paid",
  open: "Open",
  preparing: "Preparing",
  served: "Served",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function documentStatusLabel(status: string) {
  return STATUS_LABEL[status] ?? status;
}

function listedOrders({ orders, products, from, to }: Input): SalesDocument[] {
  return orders
    .filter((order) => order.status !== "cancelled" && inDateRange(order.createdAt, from, to))
    .map((order) => ({
      id: order.id,
      date: order.createdAt.slice(0, 10),
      number: order.orderNumber,
      kind: "Sale" as const,
      customer: order.customerName || "Cash sale",
      details: order.items.map((item) => lineLabel(products, item)).join(", "),
      net: money(orderTotal(order)),
      vat: 0,
      total: money(orderTotal(order)),
      status: order.status,
    }));
}

function listedInvoices(input: Input, includeVoid: boolean): SalesDocument[] {
  return input.invoices
    .filter((invoice) => {
      if (!inDateRange(invoice.date, input.from, input.to)) return false;
      if (invoice.status === "draft") return false;
      if (!includeVoid && invoice.status === "void") return false;
      return true;
    })
    .map((invoice) => {
      const totals = invoiceTotals(invoice);
      return {
        id: invoice.id,
        date: invoice.date.slice(0, 10),
        number: invoice.number || "—",
        kind: invoice.source === "sale" ? ("Sale" as const) : ("Invoice" as const),
        customer: invoice.customerName || "Cash sale",
        details: invoice.lines
          .map((line) =>
            lineLabel(input.products, {
              productId: line.productId,
              name: line.description,
              quantity: line.quantity,
            })
          )
          .join(", "),
        net: totals.net,
        vat: totals.vat,
        total: totals.gross,
        status: invoice.status,
      };
    });
}

function byDateThenNumber(rows: SalesDocument[]) {
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
}

/** Figures on screen. Void invoices are omitted, so they are not in the totals. */
export function salesDocuments(input: Input): SalesDocument[] {
  return byDateThenNumber([...listedOrders(input), ...listedInvoices(input, false)]);
}

/**
 * Accountant listing. Issued invoices that were later void stay in the series.
 * Drafts stay out: they were never issued and have no invoice number.
 */
export function salesListing(input: Input): SalesDocument[] {
  return byDateThenNumber([...listedOrders(input), ...listedInvoices(input, true)]);
}

export function voidedSupplies(documents: SalesDocument[]) {
  const voided = documents.filter((row) => row.status === "void");
  return {
    count: voided.length,
    net: money(voided.reduce((sum, row) => sum + row.net, 0)),
    vat: money(voided.reduce((sum, row) => sum + row.vat, 0)),
    total: money(voided.reduce((sum, row) => sum + row.total, 0)),
  };
}

export function salesProductMix(input: Input): SalesProductRow[] {
  const map = new Map<string, SalesProductRow>();
  const add = (name: string, quantity: number, amount: number, productId?: string | null) => {
    const soldBy = lineSoldBy(input.products, { productId, description: name });
    const current = map.get(name) ?? { name, qty: 0, amount: 0, weight: soldBy === "weight" };
    current.qty += quantity;
    current.amount += amount;
    map.set(name, current);
  };

  for (const order of input.orders) {
    if (order.status === "cancelled" || !inDateRange(order.createdAt, input.from, input.to)) continue;
    for (const item of order.items) add(item.name, item.quantity, invoiceLineNet(item), item.productId);
  }
  for (const invoice of input.invoices) {
    if (invoice.status === "draft" || invoice.status === "void" || !inDateRange(invoice.date, input.from, input.to)) {
      continue;
    }
    for (const line of invoice.lines) {
      add(line.description, line.quantity, invoiceLineNet(line), line.productId);
    }
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

export function salesReportTotals(documents: SalesDocument[]) {
  const sales = money(documents.filter((row) => row.kind === "Sale").reduce((sum, row) => sum + row.net, 0));
  const invoices = money(documents.filter((row) => row.kind === "Invoice").reduce((sum, row) => sum + row.net, 0));
  const vat = money(documents.reduce((sum, row) => sum + row.vat, 0));
  const total = money(documents.reduce((sum, row) => sum + row.total, 0));
  return { sales, invoices, vat, total, net: money(sales + invoices) };
}
