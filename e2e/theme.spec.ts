import { expect, test } from "@playwright/test";

test.describe("with the operating system in dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("uses the amber dark palette", async ({ page }) => {
    await page.goto("/login");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-style", "amber");
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(15, 17, 21)");
  });
});

test.describe("with the operating system in light mode", () => {
  test.use({ colorScheme: "light" });

  test("uses the amber light palette", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 247, 248)");
  });
});
