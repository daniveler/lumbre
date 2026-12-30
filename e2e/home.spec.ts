import { expect, test } from "@playwright/test";

import { setProfileLocale, setUserModule } from "./support/local-db";
import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

test("features the user's app and opens it from its card", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(page.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
  const card = page.getByRole("main").locator('[data-slot="card"]', {
    has: page.getByRole("heading", { level: 2, name: "Lecturas" }),
  });
  // Reading has no slides until phase 4: its card says so instead of showing an empty box.
  await expect(card.getByText("Todavía no hay nada que mostrar aquí.")).toBeVisible();
  // With a single app there is nothing else to list.
  await expect(page.getByRole("region", { name: "Otras apps" })).toHaveCount(0);

  await card.getByRole("link", { name: "Abrir Lecturas" }).click();
  await expect(page).toHaveURL(/\/apps\/reading$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lecturas" })).toBeVisible();
});

test("without enabled apps, leads to the apps section of Settings", async ({ page }) => {
  await setUserModule(user.id, "reading", { enabled: false });
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(
    page.getByRole("heading", { level: 2, name: "No tienes ninguna app activada" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Elegir apps" }).click();
  await expect(page).toHaveURL(/\/settings#apps$/);
  await expect(page.getByRole("region", { name: "Apps" })).toBeInViewport();
});

test("is in the language of the user's profile", async ({ page }) => {
  await setProfileLocale(user.id, "en");
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(page.getByRole("heading", { level: 1, name: "Home" })).toBeVisible();
  await expect(page.getByText("Nothing to show here yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Reading" })).toBeVisible();
});
