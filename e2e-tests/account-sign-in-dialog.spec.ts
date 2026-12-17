import { expect, test } from "@playwright/test";

test("open the account creation dialog", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});
