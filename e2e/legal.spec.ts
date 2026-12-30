import { expect, test } from "@playwright/test";

import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

// Google's OAuth consent screen links to the home page, /privacy and /terms: all must work without a session.

test("the sign-in page says what Lumbre is and links to the privacy policy", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Lumbre es un panel personal")).toBeVisible();

  await page
    .getByRole("navigation", { name: "Información legal" })
    .getByRole("link", { name: "Privacidad" })
    .click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Política de privacidad" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Datos de Google" })).toBeVisible();
  await expect(page.getByText("requisitos de uso limitado")).toBeVisible();
  await expect(page.getByText("proyecto personal y no comercial de Daniel")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "daniel01velerdas@gmail.com" }).first(),
  ).toHaveAttribute("href", "mailto:daniel01velerdas@gmail.com");
  await expect(page).toHaveTitle("Política de privacidad · Lumbre");
});

test("the privacy policy is in English for English browsers", async ({ browser }) => {
  const context = await browser.newContext({ locale: "en-GB" });
  const page = await context.newPage();
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  await expect(page.getByText("Limited Use requirements")).toBeVisible();
  await context.close();
});

test("a signed-in user can read the privacy policy too", async ({ page }) => {
  const user = await createTestUser();
  try {
    await page.goto("/login");
    await signIn(page, user.email, user.password);
    await expect(page).toHaveURL(/\/$/);

    await page.goto("/privacy");
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Política de privacidad" }),
    ).toBeVisible();
  } finally {
    await deleteTestUser(user);
  }
});

test("every page carries the Search Console verification tag", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator('meta[name="google-site-verification"]')).toHaveAttribute(
    "content",
    "gE1JOHpnJ1fPap_omG6fpwrSf5q3HndmiBvFzrnGtY8",
  );
});

test("the terms of service are public and linked from the sign-in page and the privacy policy", async ({
  page,
}) => {
  await page.goto("/login");
  await page
    .getByRole("navigation", { name: "Información legal" })
    .getByRole("link", { name: "Condiciones" })
    .click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Condiciones del servicio" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Ley aplicable" })).toBeVisible();
  await expect(page).toHaveTitle("Condiciones del servicio · Lumbre");

  // The terms point to the privacy policy, and the policy back to the terms.
  await page.getByRole("link", { name: "política de privacidad" }).first().click();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.getByRole("link", { name: "condiciones del servicio" }).click();
  await expect(page).toHaveURL(/\/terms$/);
});

test("the terms of service are in English for English browsers", async ({ browser }) => {
  const context = await browser.newContext({ locale: "en-GB" });
  const page = await context.newPage();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { level: 1, name: "Terms of service" })).toBeVisible();
  await expect(page.getByText("governed by Spanish law")).toBeVisible();
  await context.close();
});
