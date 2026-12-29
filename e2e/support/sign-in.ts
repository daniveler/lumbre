import { expect, type Page } from "@playwright/test";

/** Fills and submits the Spanish sign-in form (tests use an es-ES browser). */
export async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

/**
 * Signs out from the home page and waits for the sign-in page. Filling the form while the redirect is
 * still in flight loses the input when the page swaps in.
 */
export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
}
