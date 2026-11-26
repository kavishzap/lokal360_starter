import { describe, expect, it } from "vitest";
import { exclusiveUnitPrice, invoiceTotals, pricedLineTotals } from "@/lib/accounting";
import { normalizeCompanyVat, vatNumberError } from "@/lib/company";

describe("VAT registration", () => {
  it("requires an 8-digit MRA number only when the business is registered", () => {
    expect(vatNumberError("VAT20345678")).toBeNull();
    expect(vatNumberError("20345678")).toBeNull();
    expect(vatNumberError("VAT9")).toBe("Enter the 8-digit VAT number from the MRA.");
    expect(normalizeCompanyVat({ vatNumber: "VAT20345678" }).vatRegistered).toBe(true);
    expect(normalizeCompanyVat({ vatNumber: "" }).vatRegistered).toBe(false);
    expect(normalizeCompanyVat({ vatRegistered: false, vatNumber: "VAT20345678" }).vatRegistered).toBe(false);
  });

  it("keeps an inclusive price as the amount the customer pays", () => {
    const typed = [{ quantity: 1, unitPrice: 115, vatRate: 15 }];
    expect(pricedLineTotals(typed, "inclusive")).toMatchObject({ net: 100, vat: 15, gross: 115 });
    const stored = exclusiveUnitPrice(115, 15, "inclusive");
    expect(invoiceTotals({ lines: [{ quantity: 1, unitPrice: stored, vatRate: 15 }] }).gross).toBe(115);
  });

  it("adds 15% when prices exclude VAT, and adds nothing when VAT is off", () => {
    const typed = [{ quantity: 1, unitPrice: 100, vatRate: 15 }];
    expect(pricedLineTotals(typed, "exclusive").gross).toBe(115);
    expect(pricedLineTotals(typed, "none")).toMatchObject({ vat: 0, gross: 100 });
  });
});
