import { expect, test, type Page } from "@playwright/test";

import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

test("signs in, shows who is signed in and signs out", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(`Sesión iniciada como ${user.email}`)).toBeVisible();

  // A signed-in user who opens /login goes back home.
  await page.goto("/login");
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);

  // The session is gone: the home page is protected again.
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

test("rejects a wrong password without saying whether the account exists", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, user.email, "not-the-password");

  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveText(
    "El correo o la contraseña no son correctos.",
  );
  await expect(page).toHaveURL(/\/login$/);
  // The email is kept so the user only retypes the password.
  await expect(page.getByLabel("Correo electrónico")).toHaveValue(user.email);
});

test("validates the fields before calling Supabase", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, "not-an-email", "");

  await expect(page.getByText("Introduce un correo electrónico válido.")).toBeVisible();
  await expect(page.getByText("Introduce tu contraseña.")).toBeVisible();
});

test("returns to the page the visitor asked for", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);

  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL(/\/settings$/);
});

test("ignores a next parameter that points to another site", async ({ page }) => {
  await page.goto("/login?next=//evil.example");
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL(/^http:\/\/localhost:3100\/$/);
});
