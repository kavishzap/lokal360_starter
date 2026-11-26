"use client";

import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ReportQuery } from "@/hooks/use-report-query";
import { useTranslate } from "@/i18n/use-translate";
import { APP_NAME } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { REPORT_AUDIENCES, REPORT_PERIODS } from "@/lib/reports";
import { useAppStore } from "@/store/app-store";

export function ReportShell({
  title,
  description,
  query,
  actions,
  children,
}: {
  title: string;
  description: string;
  query: ReportQuery;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const company = useAppStore((state) => state.company);
  const { t } = useTranslate();
  const audienceMeta = REPORT_AUDIENCES.find((row) => row.value === query.audience);
  const registration = [
    company?.brn ? `BRN ${company.brn}` : "",
    company && company.vatRegistered !== false && company.vatNumber ? `VAT ${company.vatNumber}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div>
      <PageHeader title={title} description={description} />

      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">{t("Prepared for")}</span>
            <Select
              value={query.audience}
              onValueChange={(value) => query.setAudience(value as ReportQuery["audience"])}
            >
              <SelectTrigger className="h-9 w-full bg-slate-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_AUDIENCES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.label)} — {t(option.hint)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-slate-700">{t("Period")}</span>
            <Select
              value={query.period}
              onValueChange={(value) => query.setPeriod(value as ReportQuery["period"])}
            >
              <SelectTrigger className="h-9 w-full bg-slate-50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_PERIODS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          {actions ?? (
            <Button
              className="h-9"
              onClick={() =>
                toast.message("PDF export is not connected yet.", {
                  description: `${title} for ${audienceMeta?.label}, ${query.label}.`,
                })
              }
            >
              <FileDown /> {t("Generate PDF")}
            </Button>
          )}
        </div>
        {query.period === "custom" ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-slate-700">{t("From")}</span>
              <Input
                type="date"
                value={query.customFrom}
                onChange={(event) => query.setCustomFrom(event.target.value)}
                className="h-9 bg-slate-50"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-slate-700">{t("To")}</span>
              <Input
                type="date"
                value={query.customTo}
                onChange={(event) => query.setCustomTo(event.target.value)}
                className="h-9 bg-slate-50"
              />
            </label>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-sky-800 bg-sky-700 px-6 py-4 text-white">
          <p className="text-xs font-medium tracking-[0.16em] text-sky-100 uppercase">
            {company?.name?.trim() || APP_NAME}
          </p>
          {registration ? <p className="text-xs text-sky-100">{registration}</p> : null}
          <p className="mt-1 text-lg font-semibold">{title}</p>
          <p className="text-sm text-sky-100">
            {audienceMeta ? t(audienceMeta.label) : ""} · {formatDate(query.from)} – {formatDate(query.to)}
          </p>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
