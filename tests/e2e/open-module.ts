import type { Page } from "@playwright/test";

const HIDDEN: Record<string, string> = {
  Zones: "/dashboard/zones",
  Tables: "/dashboard/tables",
  Categories: "/dashboard/categories",
  Units: "/dashboard/units",
  Ingredients: "/dashboard/ingredients",
  "Menu Items": "/dashboard/menu-items",
  Customers: "/dashboard/customers",
  Inventory: "/dashboard/inventory",
  "Balance Inventory": "/dashboard/balance-inventory",
  Suppliers: "/dashboard/suppliers",
  Purchases: "/dashboard/purchases",
  "Chart of Accounts": "/dashboard/chart-of-accounts",
  "Journal Book": "/dashboard/journal",
  Ledger: "/dashboard/ledger",
  Cashbook: "/dashboard/cashbook",
  Assets: "/dashboard/assets",
  "Expense report": "/dashboard/reports/expenses",
};

export function hiddenModule(label: string) {
  return HIDDEN[label];
}

export async function openModule(page: Page, label: string) {
  const href = HIDDEN[label];
  if (href) {
    await page.goto(href);
    return;
  }
  const link = page.getByRole("link", { name: label, exact: true });
  if (!(await link.isVisible())) {
    const trigger = page.getByRole("button", { name: "Payroll", exact: true });
    if ((await trigger.count()) > 0 && (await trigger.getAttribute("aria-expanded")) !== "true") {
      await trigger.click();
    }
  }
  await link.click();
}
