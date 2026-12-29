import { randomUUID } from "node:crypto";

import { expect, test, type Page } from "@playwright/test";

import { field } from "./support/fields";
import { firstLinkPath, latestEmailTo } from "./support/mailbox";
import { openAccountMenu, signIn, signOut } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

async function requestReset(page: Page, email: string) {
  await page.goto("/login");
  await page.getByRole("link", { name: "¿Has olvidado tu contraseña?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await field(page, "Correo electrónico").fill(email);
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: `Si hay una cuenta con ${email}` }),
  ).toBeVisible();
}

async function chooseNewPassword(page: Page, password: string) {
  await field(page, "Contraseña nueva", { exact: true }).fill(password);
  await field(page, "Repite la contraseña nueva").fill(password);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
}

test("resets a forgotten password with the emailed link", async ({ page }) => {
  await requestReset(page, user.email);

  const email = await latestEmailTo(user.email);
  expect(email.Subject).toBe("Restablece tu contraseña · Reset your password");
  const linkPath = firstLinkPath(email.HTML);
  expect(linkPath).toMatch(
    /^\/auth\/confirm\?token_hash=[\w-]+&type=recovery&next=\/settings\/password$/,
  );

  // Opening the link alone spends nothing: the token is used when the button is pressed.
  await page.goto(linkPath);
  await expect(page.getByRole("heading", { name: "Restablecer contraseña" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();

  // The recovery session does not ask for the current password.
  await expect(page).toHaveURL(/\/settings\/password$/);
  await expect(field(page, "Contraseña actual")).toHaveCount(0);
  const newPassword = `nueva-${randomUUID()}`;
  await chooseNewPassword(page, newPassword);
  await expect(
    page.getByRole("status").filter({ hasText: "Tu contraseña se ha actualizado." }),
  ).toBeVisible();

  // The link works only once.
  await page.goto(linkPath);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Este enlace ha caducado o ya se ha usado. Pide uno nuevo." }),
  ).toBeVisible();

  // Only the new password works now.
  await page.goto("/");
  await signOut(page);
  await signIn(page, user.email, user.password);
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
  await signIn(page, user.email, newPassword);
  await expect(page).toHaveURL(/\/$/);
});

test("answers the same for an email without an account", async ({ page }) => {
  await requestReset(page, `nobody-${randomUUID()}@example.test`);
});

test("rejects a malformed link without calling Supabase", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=abc&type=signup");
  await expect(page.getByRole("heading", { name: "Enlace no válido" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pedir un enlace nuevo" })).toHaveAttribute(
    "href",
    "/forgot-password",
  );
});

test("changes the password from the account, asking for the current one", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await openAccountMenu(page);
  await page.getByRole("menuitem", { name: "Cambiar contraseña" }).click();
  await expect(page).toHaveURL(/\/settings\/password$/);

  const newPassword = `nueva-${randomUUID()}`;

  // Wrong current password.
  await field(page, "Contraseña actual").fill("not-the-password");
  await chooseNewPassword(page, newPassword);
  await expect(
    page.getByRole("alert").filter({ hasText: "La contraseña actual no es correcta." }),
  ).toBeVisible();

  // Field validation happens before Supabase is called.
  await field(page, "Contraseña actual").fill(user.password);
  await field(page, "Contraseña nueva", { exact: true }).fill("corta");
  await field(page, "Repite la contraseña nueva").fill("corta");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByText("La contraseña debe tener al menos 12 caracteres.")).toBeVisible();

  await field(page, "Contraseña actual").fill(user.password);
  await chooseNewPassword(page, newPassword);
  await expect(
    page.getByRole("status").filter({ hasText: "Tu contraseña se ha actualizado." }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Ir al inicio" }).click();
  await signOut(page);
  await signIn(page, user.email, newPassword);
  await expect(page).toHaveURL(/\/$/);
});

test("the password page needs a session", async ({ page }) => {
  await page.goto("/settings/password");
  await expect(page).toHaveURL(/\/login\?next=%2Fsettings%2Fpassword$/);
});
