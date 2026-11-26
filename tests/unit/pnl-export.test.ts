import { describe, expect, it } from "vitest";
import { pnlNarrative, pnlStatementRows } from "@/lib/pnl-export";
import { mraStatement, type MraStatement } from "@/lib/reports";
import type { Expense, Invoice, Order } from "@/types";

const figures: MraStatement = {
  sales: 1000,
  invoices: 500,
  turnover: 1500,
  costOfSales: 0,
  grossProfit: 1500,
  expenses: 400,
  profitBeforeTax: 1100,
  chargeableIncome: 1100,
  incomeTax: 165,
  ccrLevy: 0,
  profitForPeriod: 935,
  outputVat: 75,
  csrForNextYear: 22,
};

describe("MRA profit and loss", () => {
  it("keeps VAT out of profit and charges company tax at 15%", () => {
    const statement = mraStatement(
      {
        orders: [
          {
            status: "completed",
            createdAt: "2026-02-01T08:00:00.000Z",
            items: [{ quantity: 2, unitPrice: 500 }],
          } as Order,
        ],
        invoices: [
          {
            status: "issued",
            date: "2026-02-02",
            lines: [{ quantity: 1, unitPrice: 200, vatRate: 15 }],
          } as Invoice,
        ],
        expenses: [{ date: "2026-02-03", lines: [{ amount: 100 }] } as Expense],
      },
      "2026-01-01",
      "2026-12-31"
    );

    expect(statement.sales).toBe(1000);
    expect(statement.invoices).toBe(200);
    expect(statement.turnover).toBe(1200);
    expect(statement.outputVat).toBe(30);
    expect(statement.profitBeforeTax).toBe(1100);
    expect(statement.incomeTax).toBe(165);
    expect(statement.ccrLevy).toBe(0);
    expect(statement.profitForPeriod).toBe(935);
    expect(statement.csrForNextYear).toBe(22);
  });

  it("charges the climate levy only after Rs 50 million of turnover", () => {
    const statement = mraStatement(
      {
        orders: [
          {
            status: "completed",
            createdAt: "2026-03-01",
            items: [{ quantity: 1, unitPrice: 50_000_001 }],
          } as Order,
        ],
        invoices: [],
        expenses: [],
      },
      "2026-01-01",
      "2026-12-31"
    );
    expect(statement.ccrLevy).toBe(1_000_000.02);
    expect(statement.incomeTax).toBe(7_500_000.15);
  });

  it("does not charge tax on a loss", () => {
    const statement = mraStatement(
      {
        orders: [{ status: "completed", createdAt: "2026-03-01", items: [{ quantity: 1, unitPrice: 100 }] } as Order],
        invoices: [],
        expenses: [{ date: "2026-03-02", lines: [{ amount: 250 }] } as Expense],
      },
      "2026-01-01",
      "2026-12-31"
    );
    expect(statement.profitBeforeTax).toBe(-150);
    expect(statement.chargeableIncome).toBe(0);
    expect(statement.incomeTax).toBe(0);
    expect(statement.profitForPeriod).toBe(-150);
  });

  it("lists the trading account, tax and the VAT owed to the MRA", () => {
    const labels = pnlStatementRows(figures).map((row) => row.label);
    expect(labels).toEqual([
      "Sales",
      "Invoices before VAT",
      "Turnover",
      "Cost of sales",
      "Gross profit",
      "Expenses",
      "Profit / (loss) before tax",
      "Chargeable income",
      "Income tax at 15%",
      "Profit / (loss) for the period",
      "Output VAT at 15%",
      "Input VAT",
      "VAT payable to the MRA",
    ]);
    expect(pnlNarrative(figures)).toContain("Income tax at 15% is Rs 165.00");
  });
});
