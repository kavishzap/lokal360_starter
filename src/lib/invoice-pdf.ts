import { invoiceLineNet, invoiceLineVat, invoiceTotals } from "@/lib/accounting";
import { companyHeaderLines } from "@/lib/expense-export";
import { formatDate, formatMUR } from "@/lib/format";
import { formatLinePrice, formatLineQuantity, lineSoldBy } from "@/lib/products";
import type { CompanyProfile, Invoice, Product } from "@/types";

const STATUS_LABEL = {
  draft: "Draft",
  issued: "Issued",
  partial: "Part paid",
  paid: "Paid",
  void: "Void",
} as const;

export async function downloadInvoicePdf(
  company: CompanyProfile,
  invoice: Invoice,
  products: Product[] = []
) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const totals = invoiceTotals(invoice);
  const header = companyHeaderLines(company);

  const textX = company.logo ? 34 : margin;
  if (company.logo?.startsWith("data:image")) {
    const format = company.logo.includes("image/png") ? "PNG" : "JPEG";
    try {
      doc.addImage(company.logo, format, margin, 12, 16, 16);
    } catch {
      /* Skip a logo that cannot be drawn. */
    }
  }

  let cursor = 16;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const nameLines = doc.splitTextToSize(header[0] ?? "Company", contentWidth * 0.62);
  doc.text(nameLines, textX, cursor);
  cursor += nameLines.length * 5.2;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  header.slice(1).forEach((line) => {
    const wrapped = doc.splitTextToSize(line, contentWidth * 0.62);
    doc.text(wrapped, textX, cursor);
    cursor += wrapped.length * 3.8;
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text("INVOICE", pageWidth - margin, 16, { align: "right" });
  doc.setFontSize(11);
  doc.text(invoice.number || "DRAFT", pageWidth - margin, 22, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const meta = [
    STATUS_LABEL[invoice.status],
    `Invoice date  ${formatDate(invoice.date)}`,
    `Due date  ${formatDate(invoice.dueDate)}`,
  ];
  meta.forEach((line, index) => {
    doc.text(line, pageWidth - margin, 28 + index * 4.2, { align: "right" });
  });

  cursor = Math.max(cursor + 6, 48);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("BILL TO", margin, cursor);
  cursor += 5;
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  const customer = doc.splitTextToSize(invoice.customerName || "—", contentWidth);
  doc.text(customer, margin, cursor);
  cursor += customer.length * 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  [invoice.customerPhone, invoice.billTo].filter(Boolean).forEach((line) => {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, margin, cursor);
    cursor += wrapped.length * 3.8;
  });

  const columnWidths = [contentWidth - 122, 28, 36, 28, 30];
  autoTable(doc, {
    startY: cursor + 4,
    tableWidth: contentWidth,
    head: [["Description", "Qty", "Price", "VAT", "Total"]],
    body: invoice.lines.map((line) => {
      const soldBy = lineSoldBy(products, line);
      return [
        `${line.description}\n${line.vatRate}%`,
        formatLineQuantity(soldBy, line.quantity),
        formatLinePrice(soldBy, line.unitPrice),
        formatMUR(invoiceLineVat(line)),
        formatMUR(invoiceLineNet(line) + invoiceLineVat(line)),
      ];
    }),
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      textColor: [15, 23, 42],
      cellPadding: 1.8,
      overflow: "linebreak",
    },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: columnWidths[0] },
      1: { cellWidth: columnWidths[1], halign: "right" },
      2: { cellWidth: columnWidths[2], halign: "right" },
      3: { cellWidth: columnWidths[3], halign: "right" },
      4: { cellWidth: columnWidths[4], halign: "right" },
    },
    margin: { left: margin, right: margin, bottom: 16 },
  });

  const tableEnd = (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursor + 20;
  let y = tableEnd + 8;
  const totalsX = pageWidth - margin - 58;
  const lines = [
    ["Net", formatMUR(totals.net)],
    ["VAT", formatMUR(totals.vat)],
    ["Total", formatMUR(totals.gross)],
    ["Paid", formatMUR(totals.paid)],
    ["Balance", formatMUR(totals.balance)],
  ];
  lines.forEach(([label, value], index) => {
    const bold = label === "Total" || label === "Balance";
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(label, totalsX, y + index * 5);
    doc.text(value, pageWidth - margin, y + index * 5, { align: "right" });
  });
  y += lines.length * 5 + 4;

  if (invoice.payments.length) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("PAYMENTS", margin, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    invoice.payments.forEach((payment) => {
      const line = `${formatDate(payment.date)}  ·  ${payment.method === "cash" ? "Cash" : "Bank"}  ·  ${formatMUR(payment.amount)}${payment.reference ? `  ·  ${payment.reference}` : ""}`;
      const wrapped = doc.splitTextToSize(line, contentWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 3.8;
    });
    y += 2;
  }

  if (invoice.notes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const notes = doc.splitTextToSize(invoice.notes, contentWidth);
    doc.text(notes, margin, y);
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${header[0] ?? ""}  ·  ${invoice.number || "DRAFT"}  ·  Page ${page} of ${pages}`, margin, pageHeight - 8);
  }

  doc.save(`${invoice.number || "draft"}.pdf`);
}
