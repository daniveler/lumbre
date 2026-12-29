import { expect, test } from "@playwright/test";

test.describe("with a Spanish browser", () => {
  test.use({ locale: "es-ES" });

  test("shows the interface in Spanish", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.getByText("Inicia sesión para continuar.")).toBeVisible();
  });

  test("the language cookie wins over the browser language", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "lumbre-locale", value: "en", url: baseURL ?? "" }]);
    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByText("Sign in to continue.")).toBeVisible();
  });
});

test.describe("with a browser in an unsupported language", () => {
  test.use({ locale: "fr-FR" });

  test("falls back to Spanish", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });
});
