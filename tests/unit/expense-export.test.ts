import { describe, expect, it } from "vitest";
import { companyHeaderLines, expenseRegisterRows } from "@/lib/expense-export";
import type { CompanyProfile, Expense } from "@/types";

const company: CompanyProfile = {
  name: "Lokal Cafe",
  legalName: "Lokal Cafe Ltd",
  brn: "C123",
  vatRegistered: true,
  vatPricing: "exclusive",
  vatNumber: "VAT9",
  tan: "TAN1",
  address: "Royal Road",
  city: "Grand Baie",
  phone: "+230 000 0000",
  email: "hello@lokal.mu",
  website: "https://lokal.mu",
  logo: null,
};

describe("expense export", () => {
  it("puts the company identity at the top of the register", () => {
    expect(companyHeaderLines(company)).toEqual([
      "Lokal Cafe Ltd",
      "Lokal Cafe",
      "Royal Road, Grand Baie",
      "+230 000 0000  ·  hello@lokal.mu  ·  https://lokal.mu",
      "BRN C123  ·  VAT VAT9  ·  TAN TAN1",
    ]);
  });

  it("lists every expense line", () => {
    const expense = {
      id: "1",
      number: "EXP-1001",
      payee: "CEB",
      reference: "EL-1",
      date: "2026-11-02",
      payment: "bank",
      notes: "November",
      lines: [
        { id: "a", description: "Electricity", accountId: "acc", amount: 1200 },
        { id: "b", description: "Water", accountId: "acc", amount: 300 },
      ],
      journalEntryId: null,
      createdAt: "2026-11-02T00:00:00.000Z",
      updatedAt: "2026-11-02T00:00:00.000Z",
    } as Expense;

    const rows = expenseRegisterRows([expense]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ number: "EXP-1001", description: "Electricity", amount: 1200, paidWith: "Bank" });
    expect(rows[1]).toMatchObject({ description: "Water", amount: 300 });
  });
});
