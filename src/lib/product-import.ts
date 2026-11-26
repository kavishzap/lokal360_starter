import * as XLSX from "xlsx";

export const PRODUCT_IMPORT_HEADERS = ["name", "selling_price", "buying_price", "barcode"] as const;

export type ParsedProduct = {
  row: number;
  name: string;
  sellingPrice: number;
  buyingPrice: number;
  barcode: string;
};

export type ImportIssue = {
  row: number;
  message: string;
};

export type ParseResult =
  | { ok: false; error: string }
  | { ok: true; ready: ParsedProduct[]; issues: ImportIssue[] };

const HEADER_ERROR =
  "The first row must use these column names: name, selling_price, buying_price, barcode.";

function headerKey(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function blank(cells: unknown[]) {
  return cells.every((cell) => String(cell ?? "").trim() === "");
}

function price(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 0 ? null : Number(value.toFixed(2));
  }
  let text = String(value ?? "")
    .trim()
    .replace(/[^\d,.-]/g, "");
  if (!text) return null;
  if (/^\d+,\d{1,2}$/.test(text)) text = text.replace(",", ".");
  else text = text.replace(/,/g, "");
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Number(amount.toFixed(2));
}

function barcodeOf(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Number.isInteger(value) ? Math.trunc(value).toString() : String(value).trim();
  }
  return String(value ?? "").trim();
}

export function parseProductSheet(
  data: ArrayBuffer,
  existing: { name: string; barcode: string }[]
): ParseResult {
  const workbook = XLSX.read(data, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return { ok: false, error: "The workbook has no sheet." };

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    defval: "",
    raw: true,
    blankrows: false,
  });
  if (!matrix.length) return { ok: false, error: "The sheet has no product rows." };

  const header = (matrix[0] ?? []).map(headerKey);
  const index = Object.fromEntries(PRODUCT_IMPORT_HEADERS.map((key) => [key, header.indexOf(key)])) as Record<
    (typeof PRODUCT_IMPORT_HEADERS)[number],
    number
  >;
  if (PRODUCT_IMPORT_HEADERS.some((key) => index[key] < 0)) {
    return { ok: false, error: HEADER_ERROR };
  }

  const existingNames = new Set(existing.map((item) => item.name.trim().toLowerCase()));
  const existingBarcodes = new Set(existing.map((item) => item.barcode.trim()));
  const seenNames = new Set<string>();
  const seenBarcodes = new Set<string>();
  const ready: ParsedProduct[] = [];
  const issues: ImportIssue[] = [];

  matrix.slice(1).forEach((cells, offset) => {
    if (blank(cells)) return;
    const row = offset + 2;
    const name = String(cells[index.name] ?? "").trim();
    const barcode = barcodeOf(cells[index.barcode]);
    const sellingPrice = price(cells[index.selling_price]);
    const buyingPrice = price(cells[index.buying_price]);

    if (!name) {
      issues.push({ row, message: "Product name is required." });
      return;
    }
    if (sellingPrice === null) {
      issues.push({ row, message: "Selling price must be a number that is zero or more." });
      return;
    }
    if (buyingPrice === null) {
      issues.push({ row, message: "Buying price must be a number that is zero or more." });
      return;
    }
    if (!barcode) {
      issues.push({ row, message: "Barcode is required." });
      return;
    }

    const nameKey = name.toLowerCase();
    if (existingNames.has(nameKey)) {
      issues.push({ row, message: "A product with this name already exists." });
      return;
    }
    if (existingBarcodes.has(barcode)) {
      issues.push({ row, message: "A product with this barcode already exists." });
      return;
    }
    if (seenNames.has(nameKey)) {
      issues.push({ row, message: "This name is repeated in the file." });
      return;
    }
    if (seenBarcodes.has(barcode)) {
      issues.push({ row, message: "This barcode is repeated in the file." });
      return;
    }

    seenNames.add(nameKey);
    seenBarcodes.add(barcode);
    ready.push({ row, name, sellingPrice, buyingPrice, barcode });
  });

  if (!ready.length && !issues.length) {
    return { ok: false, error: "The sheet has no product rows." };
  }
  return { ok: true, ready, issues };
}

export function productImportTemplate() {
  const sheet = XLSX.utils.aoa_to_sheet([
    [...PRODUCT_IMPORT_HEADERS],
    ["Chicken burger", 180, 95, "2000000000001"],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Products");
  const bytes = XLSX.write(book, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
