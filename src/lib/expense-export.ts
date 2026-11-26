import { PAYMENT_LABEL, expenseTotal, money } from "@/lib/accounting";
import { shownVatNumber } from "@/lib/company";
import { formatDate, formatMUR } from "@/lib/format";
import type { CompanyProfile, Expense } from "@/types";

const HEADERS = [
  "Expense no.",
  "Date",
  "Payee",
  "Reference",
  "Description",
  "Paid with",
  "Amount (MUR)",
  "Notes",
] as const;

export function companyHeaderLines(company: CompanyProfile) {
  const lines = [company.legalName?.trim() || company.name?.trim() || "Company"];
  if (company.name?.trim() && company.legalName?.trim() && company.name.trim() !== company.legalName.trim()) {
    lines.push(company.name.trim());
  }
  const address = [company.address, company.city].filter(Boolean).join(", ");
  if (address) lines.push(address);
  const contact = [company.phone, company.email, company.website].filter(Boolean).join("  ·  ");
  if (contact) lines.push(contact);
  const registration = [
    company.brn ? `BRN ${company.brn}` : "",
    shownVatNumber(company) ? `VAT ${shownVatNumber(company)}` : "",
    company.tan ? `TAN ${company.tan}` : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
  if (registration) lines.push(registration);
  return lines;
}

export function expenseRegisterRows(expenses: Expense[]) {
  return [...expenses]
    .sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number))
    .flatMap((expense) => {
      const lines = expense.lines.length
        ? expense.lines
        : [{ description: "", amount: 0 }];
      return lines.map((line) => ({
        number: expense.number,
        date: formatDate(expense.date),
        payee: expense.payee,
        reference: expense.reference,
        description: line.description,
        paidWith: PAYMENT_LABEL[expense.payment],
        amount: money(line.amount),
        notes: expense.notes,
      }));
    });
}

function fileStamp() {
  return new Date().toISOString().slice(0, 10);
}

export async function downloadExpenseExcel(company: CompanyProfile, expenses: Expense[]) {
  const rows = expenseRegisterRows(expenses);
  const total = money(expenses.reduce((sum, expense) => sum + expenseTotal(expense), 0));
  const XLSX = await import("xlsx");
  const header = companyHeaderLines(company);
  const sheetRows: (string | number)[][] = [
    ...header.map((line) => [line]),
    [],
    ["Expense register"],
    ["Full list of recorded expenses"],
    [`Prepared ${formatDate(new Date().toISOString())}`],
    [`${expenses.length} expense${expenses.length === 1 ? "" : "s"}`],
    [],
    [...HEADERS],
    ...rows.map((row) => [
      row.number,
      row.date,
      row.payee,
      row.reference,
      row.description,
      row.paidWith,
      row.amount,
      row.notes,
    ]),
    [],
    ["", "", "", "", "", "Total", total, ""],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(sheetRows);
  sheet["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 20 },
    { wch: 14 },
    { wch: 24 },
    { wch: 12 },
    { wch: 14 },
    { wch: 20 },
  ];
  sheet["!pageSetup"] = {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  sheet["!margins"] = {
    left: 0.4,
    right: 0.4,
    top: 0.5,
    bottom: 0.5,
    header: 0.2,
    footer: 0.2,
  };
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Expenses");
  XLSX.writeFile(book, `expense-register-${fileStamp()}.xlsx`);
}

export async function downloadExpensePdf(company: CompanyProfile, expenses: Expense[]) {
  const rows = expenseRegisterRows(expenses);
  const total = money(expenses.reduce((sum, expense) => sum + expenseTotal(expense), 0));
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const tableWidth = pageWidth - margin * 2;
  const header = companyHeaderLines(company);
  const textX = company.logo ? 30 : margin;
  if (company.logo?.startsWith("data:image")) {
    const format = company.logo.includes("image/png") ? "PNG" : "JPEG";
    try {
      doc.addImage(company.logo, format, margin, 8, 16, 16);
    } catch {
      /* A logo that cannot be drawn is left off the page. */
    }
  }
  const maxText = pageWidth - textX - margin;
  let cursor = 12;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const nameLines = doc.splitTextToSize(header[0] ?? "Company", maxText);
  doc.text(nameLines, textX, cursor);
  cursor += nameLines.length * 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  header.slice(1).forEach((line) => {
    const wrapped = doc.splitTextToSize(line, maxText);
    doc.text(wrapped, textX, cursor);
    cursor += wrapped.length * 3.6;
  });

  cursor = Math.max(cursor + 4, 28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Expense register", margin, cursor);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const subtitle = doc.splitTextToSize(
    `Full list  ·  Prepared ${formatDate(new Date().toISOString())}  ·  ${expenses.length} expense${expenses.length === 1 ? "" : "s"}`,
    tableWidth
  );
  doc.text(subtitle, margin, cursor + 4);
  cursor += 4 + subtitle.length * 3.6;

  const columnWidths = [24, 26, 40, 28, 52, 26, 28, tableWidth - 224];
  autoTable(doc, {
    startY: cursor + 2,
    tableWidth,
    head: [[...HEADERS]],
    body: rows.map((row) => [
      row.number,
      row.date,
      row.payee,
      row.reference,
      row.description,
      row.paidWith,
      formatMUR(row.amount),
      row.notes,
    ]),
    foot: [["", "", "", "", "", "Total", formatMUR(total), ""]],
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      textColor: [15, 23, 42],
      cellPadding: 1.4,
      overflow: "linebreak",
    },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: columnWidths[0] },
      1: { cellWidth: columnWidths[1] },
      2: { cellWidth: columnWidths[2] },
      3: { cellWidth: columnWidths[3] },
      4: { cellWidth: columnWidths[4] },
      5: { cellWidth: columnWidths[5] },
      6: { cellWidth: columnWidths[6], halign: "right" },
      7: { cellWidth: columnWidths[7] },
    },
    margin: { left: margin, right: margin, bottom: 12 },
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${header[0] ?? ""}  ·  Page ${page} of ${pages}`, margin, pageHeight - 6);
  }

  doc.save(`expense-register-${fileStamp()}.pdf`);
}
