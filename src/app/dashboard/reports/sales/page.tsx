"use client";

import { FileSpreadsheet, FileText } from "lucide-react";
import { useMemo } from "react";
import { ReportShell } from "@/components/reports/report-shell";
import { Button } from "@/components/ui/button";
import { useReportQuery } from "@/hooks/use-report-query";
import { useTranslate } from "@/i18n/use-translate";
import { formatDate, formatMUR } from "@/lib/format";
import { formatLineQuantity } from "@/lib/products";
import { percent, REPORT_AUDIENCES } from "@/lib/reports";
import { downloadSalesExcel, downloadSalesPdf } from "@/lib/sales-export";
import { salesDocuments, salesListing, salesProductMix, salesReportTotals, voidedSupplies } from "@/lib/sales-report";
import { useAppStore } from "@/store/app-store";

export default function SalesReportPage() {
  const { t } = useTranslate();
  const orders = useAppStore((state) => state.orders);
  const invoices = useAppStore((state) => state.invoices);
  const products = useAppStore((state) => state.products);
  const company = useAppStore((state) => state.company);
  const query = useReportQuery();
  const ownerView = query.audience === "owner";
  const audienceLabel = REPORT_AUDIENCES.find((row) => row.value === query.audience)?.label ?? "Accountant";

  const input = useMemo(
    () => ({
      orders: orders ?? [],
      invoices: invoices ?? [],
      products: products ?? [],
      from: query.from,
      to: query.to,
    }),
    [orders, invoices, products, query.from, query.to]
  );
  const documents = useMemo(() => salesDocuments(input), [input]);
  const listing = useMemo(() => salesListing(input), [input]);
  const byProduct = useMemo(() => salesProductMix(input), [input]);
  const figures = salesReportTotals(documents);
  const top = byProduct[0];

  function exportReport(kind: "pdf" | "excel") {
    const payload = {
      company,
      from: query.from,
      to: query.to,
      periodLabel: query.label,
      audienceLabel,
      documents: listing,
      products: byProduct,
      sales: figures.sales,
      invoices: figures.invoices,
      vat: figures.vat,
      total: figures.total,
      voided: voidedSupplies(listing),
    };
    if (kind === "pdf") return downloadSalesPdf(payload);
    return downloadSalesExcel(payload);
  }

  return (
    <ReportShell
      title="Sales report"
      description="POS sales and customer invoices for the period. Drafts, void invoices and cancelled sales are left out of these figures. The export lists every void invoice, marks it Void, and keeps it out of the taxable total."
      query={query}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-9 bg-white px-3" onClick={() => void exportReport("pdf")}>
            <FileText />
            {t("Export PDF")}
          </Button>
          <Button variant="outline" className="h-9 bg-white px-3" onClick={() => void exportReport("excel")}>
            <FileSpreadsheet />
            {t("Export Excel")}
          </Button>
        </div>
      }
    >
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("POS sales")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.sales)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("Invoices")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.invoices)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("VAT")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.vat)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("Total")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.total)}</p>
        </div>
      </div>

      {ownerView && top && figures.net > 0 ? (
        <p className="mb-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Best seller is <span className="font-medium text-slate-900">{top.name}</span> at {formatMUR(top.amount)} (
          {percent(top.amount, figures.net)}% of sales).
        </p>
      ) : null}

      <h2 className="mb-2 text-sm font-semibold text-slate-900">{ownerView ? "Sales mix" : "By product"}</h2>
      <table className="mb-8 w-full text-sm">
        <thead className="text-left text-xs tracking-wide text-slate-500 uppercase">
          <tr>
            <th className="py-2">Product</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Amount</th>
            <th className="py-2 text-right">Share</th>
          </tr>
        </thead>
        <tbody>
          {byProduct.length === 0 ? (
            <tr>
              <td className="py-3 text-slate-500" colSpan={4}>
                No sales in this period.
              </td>
            </tr>
          ) : (
            byProduct.map((row) => (
              <tr key={row.name} className="border-t">
                <td className="py-2">{row.name}</td>
                <td className="py-2 text-right">{formatLineQuantity(row.weight ? "weight" : "piece", row.qty)}</td>
                <td className="py-2 text-right">{formatMUR(row.amount)}</td>
                <td className="py-2 text-right">{percent(row.amount, figures.net)}%</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <h2 className="mb-2 text-sm font-semibold text-slate-900">{t("Sales and invoices")}</h2>
      <table className="w-full text-sm">
        <thead className="text-left text-xs tracking-wide text-slate-500 uppercase">
          <tr>
            <th className="py-2">Date</th>
            <th className="py-2">Number</th>
            <th className="py-2">Type</th>
            <th className="py-2">Customer</th>
            <th className="py-2">Details</th>
            <th className="py-2 text-right">Net</th>
            <th className="py-2 text-right">VAT</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {documents.length === 0 ? (
            <tr>
              <td className="py-3 text-slate-500" colSpan={8}>
                No sales or invoices in this period.
              </td>
            </tr>
          ) : (
            documents.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="py-2">{formatDate(row.date)}</td>
                <td className="py-2">{row.number}</td>
                <td className="py-2">{t(row.kind)}</td>
                <td className="py-2">{row.customer}</td>
                <td className="max-w-xs truncate py-2">{row.details || "—"}</td>
                <td className="py-2 text-right">{formatMUR(row.net)}</td>
                <td className="py-2 text-right">{formatMUR(row.vat)}</td>
                <td className="py-2 text-right">{formatMUR(row.total)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </ReportShell>
  );
}
