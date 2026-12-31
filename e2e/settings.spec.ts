import { type Browser, expect, type Page, test } from "@playwright/test";

import { field } from "./support/fields";
import { featuredAppSettings, savedTheme } from "./support/local-db";
import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async ({ page }) => {
  user = await createTestUser();
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL(/\/$/);
  await page
    .getByRole("navigation", { name: "Navegación" })
    .getByRole("link", { name: "Ajustes" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Ajustes" })).toBeVisible();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

/** A fresh browser (no cookies, no local storage), as if the user signed in on another device. */
async function signInElsewhere(browser: Browser, locale = "es-ES"): Promise<Page> {
  const context = await browser.newContext({ locale });
  const page = await context.newPage();
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL(/\/$/);
  return page;
}

test("the theme is applied at once and follows the user to another device", async ({
  page,
  browser,
}) => {
  await page.getByRole("radio", { name: "Oscuro" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("radio", { name: "Oscuro" })).toBeChecked();
  // Saving runs in the background; wait for it before using another device.
  await expect.poll(() => savedTheme(user.id)).toBe("dark");

  const other = await signInElsewhere(browser);
  await expect(other.locator("html")).toHaveClass(/\bdark\b/);
  await other.context().close();
});

test("the language switches the page and follows the user to another device", async ({
  page,
  browser,
}) => {
  await page.getByRole("radio", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "English" })).toBeChecked();

  // A Spanish browser still gets English: the profile wins at sign-in.
  const other = await signInElsewhere(browser, "es-ES");
  await expect(
    other.getByRole("navigation", { name: "Navigation" }).getByRole("link", { name: "Home" }),
  ).toBeVisible();
  await other.context().close();
});

test("language and theme changed on one device show on another already signed in", async ({
  page,
  browser,
}) => {
  // The phone was signed in before the change, so nothing is re-applied at sign-in.
  const phone = await signInElsewhere(browser);
  await expect(
    phone.getByRole("navigation", { name: "Navegación" }).getByRole("link", { name: "Inicio" }),
  ).toBeVisible();

  await page.getByRole("radio", { name: "Oscuro" }).click();
  await expect.poll(() => savedTheme(user.id)).toBe("dark");
  await page.getByRole("radio", { name: "English" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();

  await phone.reload();
  await expect(
    phone.getByRole("navigation", { name: "Navigation" }).getByRole("link", { name: "Home" }),
  ).toBeVisible();
  await expect(phone.locator("html")).toHaveAttribute("lang", "en");
  await expect(phone.locator("html")).toHaveClass(/\bdark\b/);
  await phone.context().close();
});

test("saves the seconds between home slides, within the limits", async ({ page }) => {
  const seconds = field(page, "Segundos entre diapositivas");
  await expect(seconds).toHaveValue("8");

  await seconds.fill("2");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Escribe un número entero entre 3 y 60.")).toBeVisible();
  await expect(seconds).toHaveAttribute("aria-invalid", "true");

  await seconds.fill("12");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Guardado." })).toBeVisible();

  await page.reload();
  await expect(field(page, "Segundos entre diapositivas")).toHaveValue("12");
});

test("disabling an app removes it from the sidebar, and enabling brings it back", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Navegación" });
  const readingSwitch = page.getByRole("switch", { name: "Lecturas" });
  await expect(readingSwitch).toBeChecked();
  await expect(nav.getByRole("link", { name: "Lecturas" })).toBeVisible();

  await readingSwitch.click();
  await expect(readingSwitch).not.toBeChecked();
  await expect(nav.getByRole("link", { name: "Lecturas" })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("switch", { name: "Lecturas" })).not.toBeChecked();
  await page.getByRole("switch", { name: "Lecturas" }).click();
  await expect(nav.getByRole("link", { name: "Lecturas" })).toBeVisible();
});

test("links to the password change and marks Settings in the sidebar", async ({ page }) => {
  await expect(
    page.getByRole("navigation", { name: "Navegación" }).getByRole("link", { name: "Ajustes" }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Cambiar contraseña" }).click();
  await expect(page).toHaveURL(/\/settings\/password$/);
});

test("chooses which app the home features", async ({ page }) => {
  const home = page.getByRole("region", { name: "Inicio" });
  const toggle = home.getByRole("switch", { name: "Destacar la última app que has abierto" });
  const select = home.getByRole("combobox", { name: "App destacada" });
  await expect(toggle).toBeChecked();
  await expect(select).toBeDisabled();

  await toggle.click();
  await expect(select).toBeEnabled();
  await expect(select).toHaveValue("reading");
  await expect
    .poll(() => featuredAppSettings(user.id))
    .toMatchObject({
      featureLastOpened: false,
      featuredModuleId: "reading",
    });

  await page.reload();
  await expect(
    home.getByRole("switch", { name: "Destacar la última app que has abierto" }),
  ).not.toBeChecked();
});

test("remembers the last app opened, on the profile", async ({ page }) => {
  await expect.poll(() => featuredAppSettings(user.id)).toMatchObject({ lastOpenedModuleId: null });
  await page.goto("/apps/reading");
  await expect(page.getByRole("heading", { level: 1, name: "Lecturas" })).toBeVisible();
  await expect
    .poll(() => featuredAppSettings(user.id))
    .toMatchObject({ lastOpenedModuleId: "reading" });
});
