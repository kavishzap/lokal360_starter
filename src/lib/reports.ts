import { expenseTotal, invoiceLineVat, invoiceTotals, money } from "@/lib/accounting";
import { orderTotal } from "@/lib/orders";
import type { Expense, Invoice, Order } from "@/types";
import {
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subMonths,
  subQuarters,
  subYears,
} from "date-fns";

export type ReportAudience = "owner" | "accountant";
export type ReportPeriod =
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "last_quarter"
  | "this_year"
  | "last_year"
  | "custom";

export const REPORT_AUDIENCES: { value: ReportAudience; label: string; hint: string }[] = [
  { value: "owner", label: "Business owner", hint: "Summary view" },
  { value: "accountant", label: "Accountant", hint: "Full working papers" },
];

export const REPORT_PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_quarter", label: "This quarter" },
  { value: "last_quarter", label: "Last quarter" },
  { value: "this_year", label: "This year" },
  { value: "last_year", label: "Last year" },
  { value: "custom", label: "Custom dates" },
];

function iso(value: Date) {
  return format(value, "yyyy-MM-dd");
}

export function rangeForPeriod(
  period: ReportPeriod,
  customFrom: string,
  customTo: string,
  today = new Date()
) {
  switch (period) {
    case "this_month":
      return { from: iso(startOfMonth(today)), to: iso(endOfMonth(today)) };
    case "last_month": {
      const last = subMonths(today, 1);
      return { from: iso(startOfMonth(last)), to: iso(endOfMonth(last)) };
    }
    case "this_quarter":
      return { from: iso(startOfQuarter(today)), to: iso(endOfQuarter(today)) };
    case "last_quarter": {
      const last = subQuarters(today, 1);
      return { from: iso(startOfQuarter(last)), to: iso(endOfQuarter(last)) };
    }
    case "this_year":
      return { from: iso(startOfYear(today)), to: iso(endOfYear(today)) };
    case "last_year": {
      const last = subYears(today, 1);
      return { from: iso(startOfYear(last)), to: iso(endOfYear(last)) };
    }
    default:
      return {
        from: customFrom || iso(startOfYear(today)),
        to: customTo || iso(today),
      };
  }
}

export function periodLabel(period: ReportPeriod, from: string, to: string) {
  const preset = REPORT_PERIODS.find((row) => row.value === period)?.label ?? "Custom";
  if (period === "custom") return `${from} to ${to}`;
  return `${preset} · ${from} to ${to}`;
}

export function inDateRange(value: string, from: string, to: string) {
  const day = value.slice(0, 10);
  return day >= from && day <= to;
}

export function tradingTotals(
  input: { orders: Order[]; invoices: Invoice[]; expenses: Expense[] },
  from: string,
  to: string
) {
  const counted = input.invoices.filter(
    (invoice) => invoice.status !== "draft" && invoice.status !== "void" && inDateRange(invoice.date, from, to)
  );
  const till = money(
    counted
      .filter((invoice) => invoice.source === "sale")
      .reduce((sum, invoice) => sum + invoiceTotals(invoice).net, 0)
  );
  const sales = money(
    till +
      input.orders
        .filter((order) => order.status !== "cancelled" && inDateRange(order.createdAt, from, to))
        .reduce((sum, order) => sum + orderTotal(order), 0)
  );
  const invoices = money(
    counted
      .filter((invoice) => invoice.source !== "sale")
      .reduce((sum, invoice) => sum + invoiceTotals(invoice).net, 0)
  );
  const expenses = money(
    input.expenses
      .filter((expense) => inDateRange(expense.date, from, to))
      .reduce((sum, expense) => sum + expenseTotal(expense), 0)
  );
  const income = money(sales + invoices);
  return { sales, invoices, expenses, income, profit: money(income - expenses) };
}

export function currentYearTotals(
  input: { orders: Order[]; invoices: Invoice[]; expenses: Expense[] },
  today = new Date()
) {
  const { from, to } = rangeForPeriod("this_year", "", "", today);
  const totals = tradingTotals(input, from, to);
  return { sales: totals.income, expense: totals.expenses, profit: totals.profit };
}

export function percent(part: number, whole: number) {
  if (!whole) return 0;
  return Number(((part / whole) * 100).toFixed(1));
}

/** Company income tax for a local business. Export and freeport manufacturing use 3%. */
export const MRA_COMPANY_TAX_RATE = 0.15;
/** CSR is 2% of the previous year's chargeable income, so it is not deducted here. */
export const MRA_CSR_RATE = 0.02;
/** Corporate Climate Responsibility Levy, only once turnover exceeds Rs 50 million. */
export const MRA_CCR_RATE = 0.02;
export const MRA_CCR_TURNOVER = 50_000_000;
/** Compulsory VAT registration once taxable turnover exceeds Rs 3 million. */
export const MRA_VAT_REGISTRATION_TURNOVER = 3_000_000;

export type MraStatement = {
  sales: number;
  invoices: number;
  turnover: number;
  costOfSales: number;
  grossProfit: number;
  expenses: number;
  profitBeforeTax: number;
  chargeableIncome: number;
  incomeTax: number;
  ccrLevy: number;
  profitForPeriod: number;
  outputVat: number;
  csrForNextYear: number;
};

export function mraStatement(
  input: { orders: Order[]; invoices: Invoice[]; expenses: Expense[] },
  from: string,
  to: string
): MraStatement {
  const traded = tradingTotals(input, from, to);
  const outputVat = money(
    input.invoices
      .filter(
        (invoice) =>
          invoice.status !== "draft" && invoice.status !== "void" && inDateRange(invoice.date, from, to)
      )
      .reduce((sum, invoice) => sum + invoice.lines.reduce((lineSum, line) => lineSum + invoiceLineVat(line), 0), 0)
  );
  const turnover = traded.income;
  const profitBeforeTax = money(turnover - traded.expenses);
  const chargeableIncome = profitBeforeTax > 0 ? profitBeforeTax : 0;
  const incomeTax = money(chargeableIncome * MRA_COMPANY_TAX_RATE);
  const ccrLevy = turnover > MRA_CCR_TURNOVER ? money(chargeableIncome * MRA_CCR_RATE) : 0;
  return {
    sales: traded.sales,
    invoices: traded.invoices,
    turnover,
    costOfSales: 0,
    grossProfit: turnover,
    expenses: traded.expenses,
    profitBeforeTax,
    chargeableIncome,
    incomeTax,
    ccrLevy,
    profitForPeriod: money(profitBeforeTax - incomeTax - ccrLevy),
    outputVat,
    csrForNextYear: money(chargeableIncome * MRA_CSR_RATE),
  };
}
