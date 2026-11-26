import { describe, expect, it } from "vitest";
import { tradingTotals } from "@/lib/reports";
import { salesDocuments, salesListing, salesProductMix, salesReportTotals, voidedSupplies } from "@/lib/sales-report";
import type { Invoice, Order } from "@/types";

const from = "2026-01-01";
const to = "2026-12-31";

const order = {
  id: "order-1",
  orderNumber: "ORD-1001",
  customerName: "Walk-in",
  status: "completed",
  createdAt: "2026-03-01T08:00:00.000Z",
  items: [{ name: "Chicken", quantity: 2, unitPrice: 100, productId: null }],
} as Order;

const tillSale = {
  id: "inv-sale",
  number: "INV-1",
  source: "sale",
  customerName: "Cash sale",
  date: "2026-03-02",
  status: "paid",
  lines: [{ description: "Chicken", quantity: 1, unitPrice: 100, vatRate: 15, productId: null }],
} as Invoice;

const customerInvoice = {
  id: "inv-bill",
  number: "INV-2",
  source: "invoice",
  customerName: "Hotel Azur",
  date: "2026-03-03",
  status: "issued",
  lines: [{ description: "Prawns", quantity: 1, unitPrice: 200, vatRate: 15, productId: null }],
} as Invoice;

const draft = {
  id: "inv-draft",
  number: "",
  source: "invoice",
  customerName: "Draft customer",
  date: "2026-03-04",
  status: "draft",
  lines: [{ description: "Prawns", quantity: 4, unitPrice: 200, vatRate: 15, productId: null }],
} as Invoice;

const voided = {
  id: "inv-void",
  number: "INV-3",
  source: "invoice",
  customerName: "Cancelled Hotel",
  date: "2026-03-04",
  status: "void",
  lines: [{ description: "Prawns", quantity: 2, unitPrice: 200, vatRate: 15, productId: null }],
} as Invoice;

const cancelled = {
  id: "order-cancelled",
  orderNumber: "ORD-1002",
  customerName: "Cancelled",
  status: "cancelled",
  createdAt: "2026-03-05T08:00:00.000Z",
  items: [{ name: "Chicken", quantity: 9, unitPrice: 100, productId: null }],
} as Order;

describe("sales and invoice report", () => {
  const input = {
    orders: [order, cancelled],
    invoices: [tillSale, customerInvoice, draft, voided],
    products: [],
    from,
    to,
  };

  it("lists till sales and customer invoices, and leaves out drafts and cancellations", () => {
    const rows = salesDocuments(input);
    expect(rows.map((row) => row.number)).toEqual(["ORD-1001", "INV-1", "INV-2"]);
    expect(rows.find((row) => row.number === "INV-1")?.kind).toBe("Sale");
    expect(rows.find((row) => row.number === "INV-2")?.kind).toBe("Invoice");
    expect(rows.find((row) => row.number === "ORD-1001")?.kind).toBe("Sale");
    expect(rows.find((row) => row.number === "INV-2")).toMatchObject({
      customer: "Hotel Azur",
      net: 200,
      vat: 30,
      total: 230,
    });
  });

  it("matches the profit and loss split so a sale is not counted twice", () => {
    const figures = salesReportTotals(salesDocuments(input));
    const trading = tradingTotals({ orders: input.orders, invoices: input.invoices, expenses: [] }, from, to);
    expect(figures.sales).toBe(trading.sales);
    expect(figures.invoices).toBe(trading.invoices);
    expect(figures.net).toBe(trading.income);
    expect(figures.sales).toBe(300);
    expect(figures.invoices).toBe(200);
  });

  it("keeps a void invoice in the export listing and out of the taxable total", () => {
    const screen = salesDocuments(input).map((row) => row.number);
    const listing = salesListing(input);
    expect(screen).not.toContain("INV-3");
    expect(listing.map((row) => row.number)).toContain("INV-3");
    expect(listing.find((row) => row.number === "INV-3")).toMatchObject({
      status: "void",
      net: 400,
      vat: 60,
      total: 460,
    });
    expect(listing.map((row) => row.number)).not.toContain("");
    const excluded = voidedSupplies(listing);
    expect(excluded).toEqual({ count: 1, net: 400, vat: 60, total: 460 });
    expect(salesReportTotals(salesDocuments(input)).net).toBe(500);
  });

  it("mixes products from both documents", () => {
    const mix = salesProductMix(input);
    expect(mix.map((row) => row.name)).toEqual(["Chicken", "Prawns"]);
    expect(mix[0]?.amount).toBe(300);
    expect(mix[1]?.amount).toBe(200);
  });
});
