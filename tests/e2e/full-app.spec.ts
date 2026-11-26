import { expect, type Page, test } from "@playwright/test";
import { hiddenModule, openModule } from "./open-module";

const EMAIL = "admin@restaurant.com";
const PASSWORD = "Admin123!";

async function login(page: Page) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function openSection(page: Page, name: string) {
  if (!page.url().endsWith("/dashboard")) await page.goto("/dashboard");
  if (name !== "Payroll") return;
  const trigger = page.getByRole("button", { name: "Payroll", exact: true });
  if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
}

async function expectPage(page: Page, link: string, href: string, heading: string) {
  const hidden = hiddenModule(link);
  if (hidden) {
    await page.goto(hidden);
  } else {
    if (!page.url().endsWith("/dashboard")) await page.goto("/dashboard");
    const target = page.getByRole("link", { name: link, exact: true });
    if (!(await target.isVisible())) {
      await page.getByRole("button", { name: "Payroll", exact: true }).click();
    }
    await target.click();
  }
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeVisible();
}

test("shows the module cards on the dashboard", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Welcome to Lokal 360" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Operations" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accounting" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Payroll" })).toHaveCount(0);
});

test("opens every back-office page from the home cards", async ({ page }) => {
  await login(page);

  await openSection(page, "Restaurant Management");
  await expectPage(page, "Units", "/dashboard/units", "Units of measurement");
  await expectPage(page, "Sales", "/dashboard/sales", "Sales");
  await expectPage(page, "Balance Inventory", "/dashboard/balance-inventory", "Balance inventory");

  await openSection(page, "Accounting");
  await expectPage(page, "Invoicing", "/dashboard/invoices", "Invoicing");
  await expectPage(page, "Suppliers", "/dashboard/suppliers", "Suppliers");
  await expectPage(page, "Purchases", "/dashboard/purchases", "Purchases");
  await expectPage(page, "Expense and report", "/dashboard/expenses", "Expense and report");
  await expectPage(page, "Assets", "/dashboard/assets", "Assets");
  await expectPage(page, "Chart of Accounts", "/dashboard/chart-of-accounts", "Chart of Accounts");
  await expectPage(page, "Journal Book", "/dashboard/journal", "Journal Book");
  await expectPage(page, "Ledger", "/dashboard/ledger", "Ledger");
  await expectPage(page, "Cashbook", "/dashboard/cashbook", "Cashbook");

  await openSection(page, "Accounting");
  await expectPage(page, "Expense report", "/dashboard/reports/expenses", "Expense report");
  await expectPage(page, "Sales report", "/dashboard/reports/sales", "Sales report");
  await expectPage(page, "P&L", "/dashboard/reports/pnl", "Profit and loss");

  await openSection(page, "Payroll");
  await expectPage(page, "Employees", "/dashboard/payroll/employees", "Employees");
  await expectPage(page, "Leave", "/dashboard/payroll/leave", "Leave");
  await expectPage(page, "Attendance", "/dashboard/payroll/attendance", "Attendance");
  await expectPage(page, "Payslips", "/dashboard/payroll/payslips", "Payslips");
  await expectPage(page, "Pay and file", "/dashboard/payroll/run", "Pay and file");
  await expectPage(page, "Policies", "/dashboard/payroll/policies", "Payroll policies");

  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/settings$/);
  await expect(page.getByRole("heading", { name: "Settings" }).first()).toBeVisible();
  await expect(page.getByText("Demo authentication")).toHaveCount(0);
  await expect(page.getByText("Demo data")).toHaveCount(0);
});

test("keeps AI Analytics locked", async ({ page }) => {
  await login(page);
  await openSection(page, "Payroll");
  const locked = page.getByRole("button", { name: "AI Analytics", exact: true });
  await expect(locked).toBeVisible();
  await locked.click({ force: true });
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/dashboard/ai-analytics");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome to Lokal 360" })).toBeVisible();
});

test("shows names, not ids, in edit dropdowns", async ({ page }) => {
  await login(page);
  await openSection(page, "Restaurant Management");

  await openModule(page, "Tables");
  await page.getByRole("row", { name: /Table 01/ }).getByRole("button").first().click();
  const tableDialog = page.getByRole("dialog");
  await expect(tableDialog.getByRole("combobox")).toContainText("Indoor Dining");
  await expect(tableDialog.getByRole("combobox")).not.toContainText(/[0-9a-f]{8}-/);
  await page.keyboard.press("Escape");

  await page.goto("/dashboard");
  await openModule(page, "Ingredients");
  await page.getByRole("row", { name: /Chicken Breast/ }).getByRole("button").first().click();
  const ingredientDialog = page.getByRole("dialog");
  await expect(ingredientDialog.getByRole("combobox")).toContainText("Kilogram (kg)");
  await expect(ingredientDialog.getByRole("combobox")).not.toContainText(/[0-9a-f]{8}-/);
  await page.keyboard.press("Escape");

  await page.goto("/dashboard");
  await openModule(page, "Menu Items");
  await page.getByPlaceholder("Search menu items...").fill("Chicken Burger");
  const card = page
    .getByRole("img", { name: "Chicken Burger", exact: true })
    .locator("xpath=ancestor::div[contains(@class,'overflow-hidden')][1]");
  await card.getByRole("button").first().click();
  const menuDialog = page.getByRole("dialog");
  await expect(menuDialog.getByRole("combobox")).toContainText("Burgers");
  await expect(menuDialog.getByRole("combobox")).not.toContainText(/[0-9a-f]{8}-/);
});

test("signs staff in to their own page and keeps them there", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill("meera.ramdoyal@b42.mu");
  await page.locator('input[type="password"]').fill("Staff123!");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/dashboard\/me$/);
  await expect(page.getByRole("heading", { name: /Meera/ })).toBeVisible();

  await page.goto("/dashboard/journal");
  await expect(page).toHaveURL(/\/dashboard\/me$/);
});

test("saves the company name into the header", async ({ page }) => {
  await login(page);
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByPlaceholder("B42 Bistro", { exact: true }).fill("QA Bistro");
  await page.getByRole("button", { name: "Save company" }).click();
  await expect(page.getByText("Company details saved")).toBeVisible();
  await expect(page.getByText("QA Bistro").first()).toBeVisible();
});

test("switches the language and signs out", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "FR", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Opérations" })).toBeVisible();
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Operations" })).toBeVisible();

  await page.getByRole("button", { name: /Alex Martin/ }).click();
  await page.getByRole("menuitem", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
