import { create } from "zustand";
import { SIDEBAR_KEY } from "@/lib/constants";
import type { WorkspaceTab } from "@/lib/nav";
import type { ReportAudience, ReportPeriod } from "@/lib/reports";

export type CreateTarget =
  | "zone"
  | "table"
  | "category"
  | "unit"
  | "ingredient"
  | "menu-item"
  | "customer"
  | "order"
  | "inventory"
  | "supplier"
  | "purchase"
  | "invoice"
  | "expense"
  | "asset"
  | "account"
  | "journal"
  | "employee"
  | "leave"
  | "attendance"
  | "payslip"
  | null;

interface UiState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  createTarget: CreateTarget;
  reportAudience: ReportAudience;
  reportPeriod: ReportPeriod;
  reportCustomFrom: string;
  reportCustomTo: string;
  workspaceTabs: WorkspaceTab[];
  setSidebarCollapsed: (value: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (value: boolean) => void;
  requestCreate: (target: CreateTarget) => void;
  consumeCreate: (target: Exclude<CreateTarget, null>) => boolean;
  setReportAudience: (value: ReportAudience) => void;
  setReportPeriod: (value: ReportPeriod) => void;
  setReportCustomFrom: (value: string) => void;
  setReportCustomTo: (value: string) => void;
  ensureWorkspaceTab: (tab: WorkspaceTab) => void;
  closeWorkspaceTab: (key: string) => string;
}

export const useUiStore = create<UiState>((set, get) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  createTarget: null,
  reportAudience: "owner",
  reportPeriod: "this_year",
  reportCustomFrom: `${new Date().getFullYear()}-01-01`,
  reportCustomTo: new Date().toISOString().slice(0, 10),
  workspaceTabs: [{ key: "/dashboard", href: "/dashboard", title: "Dashboard" }],
  setSidebarCollapsed: (value) => {
    set({ sidebarCollapsed: value });
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SIDEBAR_KEY, JSON.stringify(value));
    }
  },
  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    get().setSidebarCollapsed(next);
  },
  setMobileNavOpen: (value) => set({ mobileNavOpen: value }),
  requestCreate: (target) => set({ createTarget: target }),
  consumeCreate: (target) => {
    if (get().createTarget !== target) return false;
    set({ createTarget: null });
    return true;
  },
  setReportAudience: (value) => set({ reportAudience: value }),
  setReportPeriod: (value) => set({ reportPeriod: value }),
  setReportCustomFrom: (value) => set({ reportCustomFrom: value }),
  setReportCustomTo: (value) => set({ reportCustomTo: value }),
  ensureWorkspaceTab: (tab) => {
    const current = get().workspaceTabs;
    const home = current.some((item) => item.key === "/dashboard")
      ? current
      : [{ key: "/dashboard", href: "/dashboard", title: "Dashboard" }, ...current];
    const existing = home.find((item) => item.key === tab.key);
    if (existing && existing.href === tab.href && existing.title === tab.title && home === current) return;
    const next = existing
      ? home.map((item) => (item.key === tab.key ? { ...item, href: tab.href, title: tab.title } : item))
      : [...home, tab];
    set({ workspaceTabs: next });
  },
  closeWorkspaceTab: (key) => {
    if (key === "/dashboard") return "/dashboard";
    const tabs = get().workspaceTabs;
    const index = tabs.findIndex((item) => item.key === key);
    const remaining = tabs.filter((item) => item.key !== key);
    const fallback = remaining[Math.max(0, index - 1)] ?? remaining[0];
    set({ workspaceTabs: remaining.length ? remaining : [{ key: "/dashboard", href: "/dashboard", title: "Dashboard" }] });
    return fallback?.href ?? "/dashboard";
  },
}));

export function hydrateUiStore() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_KEY);
    if (raw) {
      useUiStore.setState({ sidebarCollapsed: JSON.parse(raw) as boolean });
    }
  } catch {
    /* ignore */
  }
}
