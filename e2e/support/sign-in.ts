import { expect, type Page } from "@playwright/test";

import { field } from "./fields";

/** Fills and submits the Spanish sign-in form (tests use an es-ES browser). */
export async function signIn(page: Page, email: string, password: string) {
  await field(page, "Correo electrónico").fill(email);
  await field(page, "Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

/** Opens the account menu in the top bar of the shell. */
export async function openAccountMenu(page: Page) {
  await page.getByRole("button", { name: "Cuenta" }).click();
}

/**
 * Signs out from the account menu and waits for the sign-in page. Filling the form while the redirect is
 * still in flight would lose the input when the page swaps in.
 */
export async function signOut(page: Page) {
  await openAccountMenu(page);
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
}
