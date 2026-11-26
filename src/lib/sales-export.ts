import { companyHeaderLines } from "@/lib/expense-export";
import { formatDate, formatMUR } from "@/lib/format";
import { percent } from "@/lib/reports";
import { documentStatusLabel, type SalesDocument, type SalesProductRow } from "@/lib/sales-report";
import type { CompanyProfile } from "@/types";

export type SalesExportInput = {
  company: CompanyProfile;
  from: string;
  to: string;
  periodLabel: string;
  audienceLabel: string;
  documents: SalesDocument[];
  products: SalesProductRow[];
  sales: number;
  invoices: number;
  vat: number;
  total: number;
  voided: { count: number; net: number; vat: number; total: number };
};

const MIX_HEADERS = ["Product", "Qty", "Amount (MUR)", "Share"] as const;
const DOC_HEADERS = ["Date", "Number", "Type", "Status", "Customer", "Details", "Net", "VAT", "Total"] as const;

export const SALES_LISTING_NOTE =
  "Void invoices stay in this list so the invoice numbers have no gap. A void invoice is not a taxable supply. Its amount and VAT are left out of the totals above and are not output VAT. The number is not used again. Drafts are not listed because they were never issued.";

function fileStamp() {
  return new Date().toISOString().slice(0, 10);
}

function summaryRows(input: SalesExportInput): [string, number][] {
  const net = input.sales + input.invoices;
  return [
    ["POS sales before VAT", input.sales],
    ["Invoices before VAT", input.invoices],
    ["Taxable supplies", net],
    ["Output VAT", input.vat],
    ["Total, including VAT", input.total],
    ["Void invoices excluded", input.voided.net],
    ["VAT on void invoices, not declared", input.voided.vat],
  ];
}

function listingNote(input: SalesExportInput) {
  if (input.voided.count === 0) return `${SALES_LISTING_NOTE} None were void in this period.`;
  const noun = input.voided.count === 1 ? "1 void invoice" : `${input.voided.count} void invoices`;
  return `${SALES_LISTING_NOTE} ${noun}: ${formatMUR(input.voided.net)} before VAT and ${formatMUR(input.voided.vat)} VAT, excluded.`;
}

function workbookRows(input: SalesExportInput) {
  const net = input.sales + input.invoices;
  return [
    ...companyHeaderLines(input.company).map((line) => [line]),
    [],
    ["Sales and invoices"],
    [input.periodLabel],
    [`${formatDate(input.from)} to ${formatDate(input.to)}`],
    [`Prepared for ${input.audienceLabel}`],
    [],
    ["Summary"],
    ...summaryRows(input).map(([label, amount]) => [label, amount]),
    [listingNote(input)],
    [],
    ["By product"],
    [...MIX_HEADERS],
    ...input.products.map((row) => [
      row.name,
      row.weight ? `${row.qty * 1000} g` : row.qty,
      row.amount,
      `${percent(row.amount, net)}%`,
    ]),
    [],
    ["Invoice register"],
    [...DOC_HEADERS],
    ...input.documents.map((row) => [
      row.date,
      row.number,
      row.kind,
      documentStatusLabel(row.status),
      row.customer,
      row.details,
      row.net,
      row.vat,
      row.total,
    ]),
  ];
}

export async function downloadSalesExcel(input: SalesExportInput) {
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet(workbookRows(input));
  sheet["!cols"] = [
    { wch: 36 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 24 },
    { wch: 42 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
  ];
  sheet["!pageSetup"] = {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Sales and invoices");
  XLSX.writeFile(book, `sales-and-invoices-${fileStamp()}.xlsx`);
}

export async function downloadSalesPdf(input: SalesExportInput) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const tableWidth = pageWidth - margin * 2;
  const header = companyHeaderLines(input.company);
  const net = input.sales + input.invoices;

  let cursor = 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(header[0] ?? "Company", margin, cursor);
  cursor += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  header.slice(1).forEach((line) => {
    doc.text(line, margin, cursor);
    cursor += 3.8;
  });
  cursor += 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("Sales and invoices", margin, cursor);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${input.periodLabel}  ·  ${formatDate(input.from)} to ${formatDate(input.to)}  ·  Prepared for ${input.audienceLabel}`,
    margin,
    cursor + 5
  );
  cursor += 10;

  autoTable(doc, {
    startY: cursor,
    tableWidth: 170,
    head: [["", "Amount"]],
    body: summaryRows(input).map(([label, amount]) => [label, formatMUR(amount)]),
    styles: { fontSize: 8.5, textColor: [15, 23, 42], cellPadding: 1.6 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    columnStyles: { 1: { halign: "right", cellWidth: 40 } },
    didParseCell: (hook) => {
      if (hook.section !== "body") return;
      const label = Array.isArray(hook.row.raw) ? String(hook.row.raw[0] ?? "") : "";
      if (label === "Total, including VAT") hook.cell.styles.fontStyle = "bold";
      if (label.startsWith("Void") || label.startsWith("VAT on void")) hook.cell.styles.textColor = [185, 28, 28];
    },
    margin: { left: margin, right: margin },
  });

  const afterSummary = (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursor + 24;
  const note = doc.splitTextToSize(listingNote(input), tableWidth);
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(note, margin, afterSummary + 6);
  const afterNote = afterSummary + 6 + note.length * 3.6;

  autoTable(doc, {
    startY: afterNote + 4,
    tableWidth,
    head: [[...MIX_HEADERS]],
    body: input.products.map((row) => [
      row.name,
      row.weight ? `${Number((row.qty * 1000).toFixed(3))} g` : String(row.qty),
      formatMUR(row.amount),
      `${percent(row.amount, net)}%`,
    ]),
    styles: { fontSize: 8, textColor: [15, 23, 42], cellPadding: 1.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    margin: { left: margin, right: margin, bottom: 12 },
  });

  const afterMix = (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterSummary + 20;
  autoTable(doc, {
    startY: afterMix + 6,
    tableWidth,
    head: [[...DOC_HEADERS]],
    body: input.documents.map((row) => [
      formatDate(row.date),
      row.number,
      row.kind,
      documentStatusLabel(row.status),
      row.customer,
      row.details,
      formatMUR(row.net),
      formatMUR(row.vat),
      formatMUR(row.total),
    ]),
    styles: { fontSize: 7.5, textColor: [15, 23, 42], cellPadding: 1.4, overflow: "linebreak" },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    didParseCell: (hook) => {
      if (hook.section !== "body") return;
      const raw = hook.row.raw;
      const status = Array.isArray(raw) ? String(raw[3] ?? "") : "";
      if (status === "Void") hook.cell.styles.textColor = [185, 28, 28];
    },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 22 },
      2: { cellWidth: 18 },
      3: { cellWidth: 22 },
      4: { cellWidth: 32 },
      5: { cellWidth: tableWidth - 180 },
      6: { cellWidth: 22, halign: "right" },
      7: { cellWidth: 20, halign: "right" },
      8: { cellWidth: 22, halign: "right" },
    },
    margin: { left: margin, right: margin, bottom: 12 },
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${header[0] ?? ""}  ·  Sales and invoices  ·  Page ${page} of ${pages}`, margin, pageHeight - 6);
  }
  doc.save(`sales-and-invoices-${fileStamp()}.pdf`);
}
