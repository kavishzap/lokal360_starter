import type { CompanyProfile, VatPricing } from "@/types";

export function normalizeCompanyVat(company: {
  vatRegistered?: boolean;
  vatPricing?: string;
  vatNumber?: string;
}): { vatRegistered: boolean; vatPricing: VatPricing } {
  return {
    vatRegistered:
      typeof company.vatRegistered === "boolean" ? company.vatRegistered : Boolean(company.vatNumber?.trim()),
    vatPricing: company.vatPricing === "inclusive" ? "inclusive" : "exclusive",
  };
}

/** Mauritius VAT registration numbers are 8 digits, with or without a VAT prefix. */
export function vatNumberError(value: string) {
  const digits = value.replace(/\s+/g, "").replace(/^VAT/i, "");
  if (!/^\d{8}$/.test(digits)) return "Enter the 8-digit VAT number from the MRA.";
  return null;
}

export function shownVatNumber(company: { vatRegistered?: boolean; vatNumber?: string }) {
  if (company.vatRegistered === false) return "";
  return company.vatNumber?.trim() ?? "";
}

export function defaultCompany(): CompanyProfile {
  return {
    name: "B42 Bistro",
    legalName: "B42 Bistro Ltd",
    brn: "C18123456",
    vatRegistered: true,
    vatPricing: "exclusive",
    vatNumber: "VAT20345678",
    tan: "12345678",
    address: "Royal Road",
    city: "Grand Baie",
    phone: "+230 263 4200",
    email: "hello@b42bistro.mu",
    website: "https://b42bistro.mu",
    logo: null,
  };
}

export function companyInitials(name: string) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
  return letters || "B42";
}
