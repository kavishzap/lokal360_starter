import { companyHeaderLines } from "@/lib/expense-export";
import { formatDate, formatMUR } from "@/lib/format";
import { percent, type MraStatement } from "@/lib/reports";
import type { CompanyProfile } from "@/types";

export type PnlExportInput = {
  company: CompanyProfile;
  from: string;
  to: string;
  periodLabel: string;
  audienceLabel: string;
  figures: MraStatement;
  vatRegistered: boolean;
};

const HEADERS = ["Particulars", "Amount (MUR)", "Of turnover"] as const;

const STRONG = new Set([
  "Turnover",
  "Gross profit",
  "Profit / (loss) before tax",
  "Chargeable income",
  "Profit / (loss) for the period",
  "VAT payable to the MRA",
]);

export function pnlNarrative(figures: MraStatement) {
  if (figures.turnover === 0 && figures.expenses === 0) return "No sales or invoices in this period.";
  if (figures.profitBeforeTax < 0) {
    return `Turnover ${formatMUR(figures.turnover)}. Loss before tax ${formatMUR(Math.abs(figures.profitBeforeTax))}. No company income tax is due. A loss may be carried forward for 5 income years.`;
  }
  const margin = percent(figures.profitForPeriod, figures.turnover);
  return `Turnover ${formatMUR(figures.turnover)}. Profit before tax ${formatMUR(figures.profitBeforeTax)}. Income tax at 15% is ${formatMUR(figures.incomeTax)}. Profit for the period ${formatMUR(figures.profitForPeriod)} (${margin}% of turnover).`;
}

export function pnlLegalNote(figures: MraStatement, vatRegistered: boolean) {
  const lines = [
    "Amounts are in Mauritian rupees. Turnover is sales plus issued invoices, exclusive of VAT. Cancelled sales, drafts and void invoices are left out.",
    "Cost of sales is nil because purchases and stock are not in these books, so gross profit equals turnover.",
    "Recorded expenses are taken as incurred wholly in producing gross income. Entertainment, private costs, capital costs and income tax are not identified separately, and income tax is not deductible.",
    "Company income tax is 15% of chargeable income. The 3% rate applies only to export of goods and the other cases listed by the MRA.",
    `CSR of 2% is due on the previous year's chargeable income, so it is not deducted here. On this period's chargeable income the next CSR fund would be ${formatMUR(figures.csrForNextYear)}.`,
    figures.ccrLevy > 0
      ? "A Corporate Climate Responsibility Levy of 2% applies because turnover exceeds Rs 50,000,000."
      : "The Corporate Climate Responsibility Levy of 2% applies only when turnover exceeds Rs 50,000,000.",
    "Output VAT at 15% on invoices is payable to the Mauritius Revenue Authority and is not income. Expenses do not record input VAT, and counter sales have no VAT split in these books.",
  ];
  if (!vatRegistered && figures.turnover > 3_000_000) {
    lines.push("Taxable turnover exceeds Rs 3,000,000. VAT registration is compulsory.");
  }
  return lines;
}

export function pnlStatementRows(figures: MraStatement) {
  const lines: [string, number][] = [
    ["Sales", figures.sales],
    ["Invoices before VAT", figures.invoices],
    ["Turnover", figures.turnover],
    ["Cost of sales", figures.costOfSales === 0 ? 0 : -figures.costOfSales],
    ["Gross profit", figures.grossProfit],
    ["Expenses", -figures.expenses],
    ["Profit / (loss) before tax", figures.profitBeforeTax],
    ["Chargeable income", figures.chargeableIncome],
    ["Income tax at 15%", -figures.incomeTax],
  ];
  if (figures.ccrLevy > 0) {
    lines.push(["Corporate Climate Responsibility Levy at 2%", -figures.ccrLevy]);
  }
  lines.push(
    ["Profit / (loss) for the period", figures.profitForPeriod],
    ["Output VAT at 15%", figures.outputVat],
    ["Input VAT", 0],
    ["VAT payable to the MRA", figures.outputVat]
  );
  return lines.map(([label, amount]) => ({
    label,
    amount,
    share: `${percent(Math.abs(amount), figures.turnover)}%`,
    strong: STRONG.has(label),
  }));
}

function fileStamp() {
  return new Date().toISOString().slice(0, 10);
}

function statementSheet(input: PnlExportInput) {
  const rows = pnlStatementRows(input.figures);
  return [
    ...companyHeaderLines(input.company).map((line) => [line]),
    [],
    ["Profit and loss"],
    [input.periodLabel],
    [`${formatDate(input.from)} to ${formatDate(input.to)}`],
    [`Prepared for ${input.audienceLabel}`],
    [`Prepared ${formatDate(new Date().toISOString())}`],
    [],
    [pnlNarrative(input.figures)],
    ...pnlLegalNote(input.figures, input.vatRegistered).map((line) => [line]),
    [],
    [...HEADERS],
    ...rows.map((row) => [row.label, row.amount, row.share]),
  ];
}

export async function downloadPnlExcel(input: PnlExportInput) {
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet(statementSheet(input));
  sheet["!cols"] = [{ wch: 48 }, { wch: 18 }, { wch: 14 }];
  sheet["!pageSetup"] = {
    paperSize: 9,
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  sheet["!margins"] = {
    left: 0.5,
    right: 0.5,
    top: 0.5,
    bottom: 0.5,
    header: 0.2,
    footer: 0.2,
  };
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Profit and loss");
  XLSX.writeFile(book, `profit-and-loss-${fileStamp()}.xlsx`);
}

export async function downloadPnlPdf(input: PnlExportInput) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const tableWidth = pageWidth - margin * 2;
  const header = companyHeaderLines(input.company);
  const textX = input.company.logo ? 34 : margin;

  if (input.company.logo?.startsWith("data:image")) {
    const format = input.company.logo.includes("image/png") ? "PNG" : "JPEG";
    try {
      doc.addImage(input.company.logo, format, margin, 12, 16, 16);
    } catch {
      /* A logo that cannot be drawn is left off the page. */
    }
  }

  const maxText = pageWidth - textX - margin;
  let cursor = 16;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const nameLines = doc.splitTextToSize(header[0] ?? "Company", maxText);
  doc.text(nameLines, textX, cursor);
  cursor += nameLines.length * 5.2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  header.slice(1).forEach((line) => {
    const wrapped = doc.splitTextToSize(line, maxText);
    doc.text(wrapped, textX, cursor);
    cursor += wrapped.length * 3.8;
  });

  cursor = Math.max(cursor + 6, 36);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text("Profit and loss", margin, cursor);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const subtitle = doc.splitTextToSize(
    `${input.periodLabel}  ·  ${formatDate(input.from)} to ${formatDate(input.to)}  ·  Prepared for ${input.audienceLabel}`,
    tableWidth
  );
  doc.text(subtitle, margin, cursor + 5);
  cursor += 5 + subtitle.length * 3.8;

  const note = doc.splitTextToSize(
    [pnlNarrative(input.figures), ...pnlLegalNote(input.figures, input.vatRegistered)].join(" "),
    tableWidth
  );
  doc.text(note, margin, cursor + 2);
  cursor += 2 + note.length * 3.8;

  const rows = pnlStatementRows(input.figures);
  const lineWidth = tableWidth - 78;
  autoTable(doc, {
    startY: cursor + 4,
    tableWidth,
    head: [[...HEADERS]],
    body: rows.map((row) => [row.label, formatMUR(row.amount), row.share]),
    styles: {
      font: "helvetica",
      fontSize: 9,
      textColor: [15, 23, 42],
      cellPadding: 2,
      overflow: "linebreak",
    },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: lineWidth },
      1: { cellWidth: 46, halign: "right" },
      2: { cellWidth: 32, halign: "right" },
    },
    didParseCell: (hook) => {
      if (hook.section !== "body") return;
      const row = hook.row.raw;
      const label = Array.isArray(row) ? String(row[0] ?? "") : "";
      if (STRONG.has(label)) hook.cell.styles.fontStyle = "bold";
      const raw = hook.cell.raw;
      if (hook.column.index === 1 && typeof raw === "string" && raw.includes("-")) {
        hook.cell.styles.textColor = [185, 28, 28];
      }
    },
    margin: { left: margin, right: margin, bottom: 14 },
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${header[0] ?? ""}  ·  Profit and loss  ·  Page ${page} of ${pages}`,
      margin,
      pageHeight - 8
    );
  }

  doc.save(`profit-and-loss-${fileStamp()}.pdf`);
}
