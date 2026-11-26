"use client";

import { useMemo } from "react";
import { PiggyBank, Receipt, TrendingUp } from "lucide-react";
import { ModuleBoard } from "@/components/layout/module-board";
import { StatCard } from "@/components/shared/stat-card";
import { useTranslate } from "@/i18n/use-translate";
import { formatMUR } from "@/lib/format";
import { currentYearTotals } from "@/lib/reports";
import { useAppStore } from "@/store/app-store";

export default function DashboardPage() {
  const { t } = useTranslate();
  const orders = useAppStore((state) => state.orders);
  const invoices = useAppStore((state) => state.invoices);
  const expenses = useAppStore((state) => state.expenses);
  const totals = useMemo(
    () =>
      currentYearTotals({
        orders: orders ?? [],
        invoices: invoices ?? [],
        expenses: expenses ?? [],
      }),
    [orders, invoices, expenses]
  );

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {t("Welcome to Lokal 360")}
        </h1>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard title="Total sales" value={formatMUR(totals.sales)} hint="This year" icon={TrendingUp} tone="green" />
        <StatCard title="Total expense" value={formatMUR(totals.expense)} hint="This year" icon={Receipt} tone="amber" />
        <StatCard
          title="Total profit"
          value={formatMUR(totals.profit)}
          hint="This year"
          icon={PiggyBank}
          tone={totals.profit < 0 ? "red" : "blue"}
        />
      </div>
      <ModuleBoard />
    </div>
  );
}
