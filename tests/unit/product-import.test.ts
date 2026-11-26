import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseProductSheet } from "@/lib/product-import";

function workbook(rows: unknown[][]) {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Products");
  return XLSX.write(book, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

describe("parseProductSheet", () => {
  it("reads the product columns and skips bad rows", () => {
    const data = workbook([
      ["name", "selling_price", "buying_price", "barcode"],
      ["Chicken burger", 180, 95, "2000000000001"],
      ["", 10, 5, "2000000000002"],
      ["Fries", 40, 12, "2000000000001"],
      ["Juice", "25,50", 10, "2000000000003"],
    ]);

    const parsed = parseProductSheet(data, []);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.ready).toEqual([
      { row: 2, name: "Chicken burger", sellingPrice: 180, buyingPrice: 95, barcode: "2000000000001" },
      { row: 5, name: "Juice", sellingPrice: 25.5, buyingPrice: 10, barcode: "2000000000003" },
    ]);
    expect(parsed.issues.map((issue) => issue.message)).toEqual([
      "Product name is required.",
      "This barcode is repeated in the file.",
    ]);
  });

  it("rejects a sheet whose headers do not match", () => {
    const parsed = parseProductSheet(workbook([["item", "price"], ["Tea", 20]]), []);
    expect(parsed).toEqual({
      ok: false,
      error: "The first row must use these column names: name, selling_price, buying_price, barcode.",
    });
  });
});
