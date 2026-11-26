import {
  Banknote,
  Calculator,
  CalendarDays,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  Package,
  Receipt,
  ScrollText,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavChild {
  href: string;
  label: string;
  icon: LucideIcon;
  locked?: boolean;
}

export interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  exact?: boolean;
  locked?: boolean;
  children?: NavChild[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
    exact: true,
  },
  {
    id: "restaurant",
    label: "Operations",
    icon: UtensilsCrossed,
    children: [
      { href: "/dashboard/products", label: "Products", icon: Package },
      { href: "/dashboard/sales", label: "Sales", icon: ClipboardList },
      { href: "/dashboard/data-import", label: "Data import", icon: FileSpreadsheet },
    ],
  },
  {
    id: "accounting",
    label: "Accounting",
    icon: Landmark,
    children: [
      { href: "/dashboard/invoices", label: "Invoicing", icon: FileText },
      { href: "/dashboard/expenses", label: "Expense and report", icon: Receipt },
      { href: "/dashboard/reports/sales", label: "Sales report", icon: TrendingUp },
      { href: "/dashboard/reports/pnl", label: "P&L", icon: Calculator },
    ],
  },
  {
    id: "payroll",
    label: "Payroll",
    icon: Users,
    children: [
      { href: "/dashboard/payroll/employees", label: "Employees", icon: Users },
      { href: "/dashboard/payroll/leave", label: "Leave", icon: CalendarDays },
      { href: "/dashboard/payroll/attendance", label: "Attendance", icon: Clock },
      { href: "/dashboard/payroll/payslips", label: "Payslips", icon: Banknote },
      { href: "/dashboard/payroll/run", label: "Pay and file", icon: Landmark },
      { href: "/dashboard/payroll/policies", label: "Policies", icon: ScrollText },
      { href: "/dashboard/ai-analytics", label: "AI Analytics", icon: Sparkles, locked: true },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    href: "/dashboard/settings",
  },
];

export const PAGE_META: Record<string, { title: string; crumbs: { label: string; href?: string }[] }> =
  {
    "/dashboard": {
      title: "Dashboard",
      crumbs: [{ label: "Dashboard" }],
    },
    "/dashboard/zones": {
      title: "Zones",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Zones" },
      ],
    },
    "/dashboard/tables": {
      title: "Tables",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Tables" },
      ],
    },
    "/dashboard/categories": {
      title: "Categories",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Categories" },
      ],
    },
    "/dashboard/units": {
      title: "Units of measurement",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Units" },
      ],
    },
    "/dashboard/ingredients": {
      title: "Ingredients",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Ingredients" },
      ],
    },
    "/dashboard/menu-items": {
      title: "Menu Items",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Menu Items" },
      ],
    },
    "/dashboard/products": {
      title: "Products",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Products" },
      ],
    },
    "/dashboard/data-import": {
      title: "Data import",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Data import" },
      ],
    },
    "/dashboard/customers": {
      title: "Customers",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Customers" },
      ],
    },
    "/dashboard/sales": {
      title: "Sales",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Sales" },
      ],
    },
    "/dashboard/inventory": {
      title: "Inventory",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Inventory" },
      ],
    },
    "/dashboard/balance-inventory": {
      title: "Balance inventory",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Operations" },
        { label: "Balance inventory" },
      ],
    },
    "/dashboard/invoices": {
      title: "Invoicing",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Invoicing" },
      ],
    },
    "/dashboard/invoices/new": {
      title: "Create invoice",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Invoicing", href: "/dashboard/invoices" },
        { label: "Create invoice" },
      ],
    },
    "/dashboard/suppliers": {
      title: "Suppliers",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Suppliers" },
      ],
    },
    "/dashboard/purchases": {
      title: "Purchases",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Purchases" },
      ],
    },
    "/dashboard/expenses": {
      title: "Expense and report",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Expense and report" },
      ],
    },
    "/dashboard/assets": {
      title: "Assets",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Assets" },
      ],
    },
    "/dashboard/chart-of-accounts": {
      title: "Chart of Accounts",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Chart of Accounts" },
      ],
    },
    "/dashboard/journal": {
      title: "Journal Book",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Journal Book" },
      ],
    },
    "/dashboard/ledger": {
      title: "Ledger",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Ledger" },
      ],
    },
    "/dashboard/cashbook": {
      title: "Cashbook",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Cashbook" },
      ],
    },
    "/dashboard/reports/expenses": {
      title: "Expense report",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Expense report" },
      ],
    },
    "/dashboard/reports/sales": {
      title: "Sales report",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Sales report" },
      ],
    },
    "/dashboard/reports/pnl": {
      title: "Profit and loss",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "P&L" },
      ],
    },
    "/dashboard/ai-analytics": {
      title: "AI Analytics",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "AI Analytics" },
      ],
    },
    "/dashboard/payroll/employees": {
      title: "Employees",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Employees" },
      ],
    },
    "/dashboard/payroll/employees/new": {
      title: "Add employee",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Employees", href: "/dashboard/payroll/employees" },
        { label: "Add employee" },
      ],
    },
    "/dashboard/payroll/leave": {
      title: "Leave",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Leave" },
      ],
    },
    "/dashboard/payroll/attendance": {
      title: "Attendance",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Attendance" },
      ],
    },
    "/dashboard/payroll/payslips": {
      title: "Payslips",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Payslips" },
      ],
    },
    "/dashboard/payroll/run": {
      title: "Pay and file",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Pay and file" },
      ],
    },
    "/dashboard/payroll/policies": {
      title: "Payroll policies",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Policies" },
      ],
    },
    "/dashboard/me": {
      title: "My pay",
      crumbs: [{ label: "My pay" }],
    },
    "/dashboard/settings": {
      title: "Settings",
      crumbs: [{ label: "Dashboard", href: "/dashboard" }, { label: "Settings" }],
    },
  };

export type WorkspaceTab = {
  key: string;
  href: string;
  title: string;
};

function moduleRoots() {
  const roots: { href: string; label: string }[] = [];
  for (const section of NAV_SECTIONS) {
    if (section.href && section.href !== "/dashboard") {
      roots.push({ href: section.href, label: section.label });
    }
    for (const child of section.children ?? []) {
      if (!child.locked) roots.push({ href: child.href, label: child.label });
    }
  }
  return roots.sort((a, b) => b.href.length - a.href.length);
}

export function workspaceTab(pathname: string): WorkspaceTab {
  if (pathname === "/dashboard") return { key: "/dashboard", href: "/dashboard", title: "Dashboard" };
  const match = moduleRoots().find((root) => pathname === root.href || pathname.startsWith(`${root.href}/`));
  if (match) return { key: match.href, href: pathname, title: match.label };
  return { key: pathname, href: pathname, title: pageMeta(pathname).title };
}

export function iconForPath(href: string): LucideIcon {
  if (href === "/dashboard") return LayoutDashboard;
  for (const section of NAV_SECTIONS) {
    if (section.href === href) return section.icon;
    const child = section.children?.find((item) => item.href === href);
    if (child) return child.icon;
  }
  return FileText;
}

export function pageMeta(pathname: string) {
  const known = PAGE_META[pathname];
  if (known) return known;
  if (/^\/dashboard\/invoices\/[^/]+$/.test(pathname)) {
    return {
      title: "Edit invoice",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Accounting" },
        { label: "Invoicing", href: "/dashboard/invoices" },
        { label: "Edit invoice" },
      ],
    };
  }
  if (/^\/dashboard\/payroll\/employees\/[^/]+$/.test(pathname)) {
    return {
      title: "Edit employee",
      crumbs: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Payroll" },
        { label: "Employees", href: "/dashboard/payroll/employees" },
        { label: "Edit employee" },
      ],
    };
  }
  return { title: "Back Office", crumbs: [{ label: "Dashboard" }] };
}
