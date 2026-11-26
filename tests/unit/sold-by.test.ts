import { beforeEach, describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { invoiceLineNet } from "@/lib/accounting";
import { emptyData } from "@/lib/storage";
import { billingQuantity, formatLineQuantity, typedQuantity } from "@/lib/products";
import { useAppStore } from "@/store/app-store";

function mustId(result: { ok: boolean; id?: string; error?: string }) {
  if (!result.ok || !result.id) throw new Error(result.ok ? "Expected a saved id" : result.error);
  return result.id;
}

beforeEach(() => {
  useAppStore.setState({ ...emptyData(), hydrated: true });
});

describe("sold by weight", () => {
  it("turns grams into kilograms and back", () => {
    expect(billingQuantity("weight", 450)).toBe(0.45);
    expect(typedQuantity("weight", 0.45)).toBe(450);
    expect(formatLineQuantity("weight", 0.45)).toBe("450 g");
    expect(billingQuantity("piece", 3)).toBe(3);
    expect(formatLineQuantity("piece", 3)).toBe("3");
  });

  it("bills 450 g of chicken at Rs 280 per kg as Rs 126", async () => {
    const product = useAppStore.getState().createProduct({
      name: "Chicken",
      sellingPrice: 280,
      buyingPrice: 180,
      soldBy: "weight",
      barcode: "",
      image: null,
    });
    const saved = await useAppStore.getState().saveInvoice({
      customerName: "Walk in",
      customerPhone: "",
      billTo: "",
      date: "2026-11-26",
      dueDate: "2026-12-10",
      notes: "",
      issue: false,
      lines: [{ productId: mustId(product), quantity: 450, unitPrice: 280, vatRate: 0 }],
    });
    const invoice = useAppStore.getState().invoices.find((row) => row.id === mustId(saved));
    expect(invoice?.lines[0]?.quantity).toBe(0.45);
    expect(invoice?.lines[0]?.unitPrice).toBe(280);
    expect(invoiceLineNet(invoice!.lines[0]!)).toBe(126);
  });

  it("records a counter sale of 450 g without a table", () => {
    const product = useAppStore.getState().createProduct({
      name: "Chicken",
      sellingPrice: 280,
      buyingPrice: 180,
      soldBy: "weight",
      barcode: "",
      image: null,
    });
    const saved = useAppStore.getState().createOrder({
      tableId: "",
      status: "completed",
      customerName: "",
      customerPhone: "",
      notes: "",
      items: [
        {
          menuItemId: "",
          categoryId: "",
          productId: mustId(product),
          name: "Chicken",
          quantity: 0.45,
          unitPrice: 280,
        },
      ],
    });
    const order = useAppStore.getState().orders.find((row) => row.id === mustId(saved));
    expect(order?.tableId).toBe("");
    expect(order?.items[0]?.quantity).toBe(0.45);
    expect(order?.items[0]?.name).toBe("Chicken");
  });

  it("numbers a till sale and a customer invoice from one series", async () => {
    useAppStore.setState({ ...createSeedData(), invoices: [], hydrated: true });
    const product = useAppStore.getState().createProduct({
      name: "Still water",
      sellingPrice: 25,
      buyingPrice: 12,
      barcode: "",
      image: null,
    });
    const draft = await useAppStore.getState().saveInvoice({
      customerName: "Harbour",
      customerPhone: "",
      billTo: "",
      date: "2026-11-26",
      dueDate: "2026-12-10",
      notes: "",
      issue: false,
      lines: [{ productId: mustId(product), quantity: 1, unitPrice: 25, vatRate: 0 }],
    });
    const draftId = mustId(draft);
    expect(useAppStore.getState().invoices.find((row) => row.id === draftId)?.number).toBe("");
    expect((await useAppStore.getState().issueInvoice(draftId)).ok).toBe(true);
    const sale = await useAppStore.getState().saveSale({
      customerName: "",
      customerPhone: "",
      date: "2026-11-26",
      notes: "",
      payment: "cash",
      lines: [{ productId: mustId(product), quantity: 2, unitPrice: 25, vatRate: 0 }],
    });
    const till = useAppStore.getState().invoices.find((row) => row.id === mustId(sale));
    const issued = useAppStore.getState().invoices.find((row) => row.id === draftId);
    expect(issued?.number).toBe("INV-1");
    expect(till?.number).toBe("INV-2");
    expect(till?.source).toBe("sale");
    expect(till?.status).toBe("paid");
  });

  it("keeps piece products as a piece count", async () => {
    const product = useAppStore.getState().createProduct({
      name: "Still water",
      sellingPrice: 25,
      buyingPrice: 12,
      barcode: "",
      image: null,
    });
    const saved = await useAppStore.getState().saveInvoice({
      customerName: "Walk in",
      customerPhone: "",
      billTo: "",
      date: "2026-11-26",
      dueDate: "2026-12-10",
      notes: "",
      issue: false,
      lines: [{ productId: mustId(product), quantity: 4, unitPrice: 25, vatRate: 0 }],
    });
    const invoice = useAppStore.getState().invoices.find((row) => row.id === mustId(saved));
    expect(useAppStore.getState().products[0]?.soldBy).toBe("piece");
    expect(invoice?.lines[0]?.quantity).toBe(4);
    expect(invoiceLineNet(invoice!.lines[0]!)).toBe(100);
  });
});
