"use client";

import { useMemo } from "react";
import { FileSpreadsheet, FileText } from "lucide-react";
import { ReportShell } from "@/components/reports/report-shell";
import { Button } from "@/components/ui/button";
import { useReportQuery } from "@/hooks/use-report-query";
import { useTranslate } from "@/i18n/use-translate";
import { formatMUR } from "@/lib/format";
import { pnlLegalNote, pnlNarrative, pnlStatementRows, downloadPnlExcel, downloadPnlPdf } from "@/lib/pnl-export";
import { normalizeCompanyVat } from "@/lib/company";
import { MRA_VAT_REGISTRATION_TURNOVER, REPORT_AUDIENCES, mraStatement } from "@/lib/reports";
import { useAppStore } from "@/store/app-store";

export default function PnlReportPage() {
  const { t } = useTranslate();
  const company = useAppStore((state) => state.company);
  const orders = useAppStore((state) => state.orders);
  const invoices = useAppStore((state) => state.invoices);
  const expenses = useAppStore((state) => state.expenses ?? []);
  const query = useReportQuery();

  const figures = useMemo(
    () =>
      mraStatement(
        { orders: orders ?? [], invoices: invoices ?? [], expenses },
        query.from,
        query.to
      ),
    [orders, invoices, expenses, query.from, query.to]
  );

  const ownerView = query.audience === "owner";
  const vatRegistered = normalizeCompanyVat(company).vatRegistered;
  const audienceLabel = REPORT_AUDIENCES.find((row) => row.value === query.audience)?.label ?? "Business owner";
  const rows = pnlStatementRows(figures);
  const vatLabels = new Set(["Output VAT at 15%", "Input VAT", "VAT payable to the MRA"]);
  const trading = rows.filter((row) => !vatLabels.has(row.label));
  const vatRows = rows.filter((row) => vatLabels.has(row.label));
  const needsVatRegistration = !vatRegistered && figures.turnover > MRA_VAT_REGISTRATION_TURNOVER;

  function exportStatement(kind: "pdf" | "excel") {
    const input = {
      company,
      from: query.from,
      to: query.to,
      periodLabel: query.label,
      audienceLabel,
      figures,
      vatRegistered,
    };
    if (kind === "pdf") return downloadPnlPdf(input);
    return downloadPnlExcel(input);
  }

  return (
    <ReportShell
      title="Profit and loss"
      description="Trading account and profit and loss in Mauritian rupees. VAT is kept out of profit, and company income tax is 15%."
      query={query}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-9 bg-white px-3" onClick={() => void exportStatement("pdf")}>
            <FileText />
            {t("Export PDF")}
          </Button>
          <Button variant="outline" className="h-9 bg-white px-3" onClick={() => void exportStatement("excel")}>
            <FileSpreadsheet />
            {t("Export Excel")}
          </Button>
        </div>
      }
    >
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("Turnover")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.turnover)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("Expenses")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.expenses)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("Income tax at 15%")}</p>
          <p className="mt-1 text-xl font-semibold">{formatMUR(figures.incomeTax)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs tracking-wide text-slate-500 uppercase">{t("Profit / (loss) for the period")}</p>
          <p className={`mt-1 text-xl font-semibold ${figures.profitForPeriod < 0 ? "text-red-600" : ""}`}>
            {formatMUR(figures.profitForPeriod)}
          </p>
        </div>
      </div>

      <p className="mb-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        {t(pnlNarrative(figures))}
      </p>

      {needsVatRegistration ? (
        <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t("Taxable turnover exceeds Rs 3,000,000. VAT registration is compulsory.")}
        </p>
      ) : null}

      <table className="w-full text-sm">
        <thead className="text-left text-xs tracking-wide text-slate-500 uppercase">
          <tr>
            <th className="py-2">{ownerView ? t("Line") : t("Particulars")}</th>
            <th className="py-2 text-right">{t("Amount")}</th>
            {ownerView ? <th className="py-2 text-right">{t("Of turnover")}</th> : null}
          </tr>
        </thead>
        <tbody>
          {trading.map((line) => (
            <tr
              key={line.label}
              className={
                line.label === "Profit / (loss) for the period"
                  ? "border-t-2 border-slate-900 font-semibold"
                  : line.strong
                    ? "border-t font-medium"
                    : "border-t border-slate-100"
              }
            >
              <td className="py-3">{t(line.label)}</td>
              <td className={`py-3 text-right ${line.amount < 0 ? "text-red-600" : ""}`}>{formatMUR(line.amount)}</td>
              {ownerView ? <td className="py-3 text-right">{line.share}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="mt-8 mb-1 text-sm font-semibold text-slate-900">{t("VAT account")}</h3>
      <p className="mb-3 text-xs text-slate-500">
        {t("Not part of profit. Output VAT on invoices is owed to the Mauritius Revenue Authority.")}
      </p>
      <table className="w-full text-sm">
        <tbody>
          {vatRows.map((line) => (
            <tr key={line.label} className={line.strong ? "border-t font-medium" : "border-t border-slate-100"}>
              <td className="py-3">{t(line.label)}</td>
              <td className="py-3 text-right">{formatMUR(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {ownerView ? null : (
        <ul className="mt-6 space-y-1 text-xs text-slate-500">
          {pnlLegalNote(figures, vatRegistered).map((line) => (
            <li key={line}>{t(line)}</li>
          ))}
        </ul>
      )}
    </ReportShell>
  );
}
