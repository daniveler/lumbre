import { expect, test } from "@playwright/test";

import { seedBooks, withLocalDb } from "./support/local-db";
import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async ({ page }) => {
  user = await createTestUser();
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await expect(page.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

test("the abandoned threshold changes which books count as abandoned", async ({ page }) => {
  const [bookId] = await seedBooks(user.id, [
    {
      title: "Los miserables",
      authors: ["Victor Hugo"],
      lastActivityAt: daysAgo(45),
      readings: [{ startedOn: "2026-10-01" }],
    },
  ]);
  await page.goto(`/apps/reading/books/${bookId}`);
  await expect(page.getByText("Leyendo · desde el 1 de octubre de 2026")).toBeVisible();

  await page.goto("/apps/reading");
  await page.getByRole("link", { name: "Ajustes de Lecturas" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ajustes de Lecturas" })).toBeVisible();
  const threshold = page.getByLabel("Considerar abandonado un libro tras");
  await expect(threshold).toHaveValue("6");
  await threshold.selectOption({ label: "1 mes sin actividad" });
  await expect(page.getByRole("status").filter({ hasText: "Guardado." })).toBeVisible();

  const [row] = await withLocalDb(
    (sql) => sql<{ months: number }[]>`
      select abandoned_after_months as months from reading.settings where user_id = ${user.id}`,
  );
  expect(row).toEqual({ months: 1 });
  await page.reload();
  await expect(page.getByLabel("Considerar abandonado un libro tras")).toHaveValue("1");

  await page.goto(`/apps/reading/books/${bookId}`);
  await expect(page.getByText("Abandonado", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sigo leyéndolo" })).toBeVisible();
});

test("Settings → Apps links to the app's own settings", async ({ page }) => {
  await page.goto("/settings#apps");
  await page
    .getByRole("region", { name: "Apps" })
    .getByRole("link", { name: "Ajustes de Lecturas" })
    .click();
  await expect(page).toHaveURL(/\/apps\/reading\/settings$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ajustes de Lecturas" })).toBeVisible();

  await page.getByRole("link", { name: "Biblioteca" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lecturas" })).toBeVisible();
});
