import { expect, test, type Page } from "@playwright/test";

import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async ({ page }) => {
  user = await createTestUser();
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await expect(page).toHaveURL(/\/$/);
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

const sidebarToggle = (page: Page) =>
  page.getByRole("button", { name: "Mostrar u ocultar la barra lateral" });

test("collapses the sidebar to icons and remembers it", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Navegación" });
  await expect(nav.getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");
  await expect(sidebarToggle(page)).toHaveAttribute("aria-expanded", "true");

  await sidebarToggle(page).click();
  await expect(sidebarToggle(page)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute("data-state", "collapsed");

  // Keyboard shortcut.
  await page.keyboard.press("Control+b");
  await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute("data-state", "expanded");
  await page.keyboard.press("Control+b");
  await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute("data-state", "collapsed");

  // The cookie makes the server render it collapsed on the next visit.
  await page.reload();
  await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute("data-state", "collapsed");
});

test("switches the language and keeps it", async ({ page }) => {
  await page.getByRole("button", { name: "Idioma" }).click();
  await page.getByRole("menuitemradio", { name: "English" }).click();

  await expect(
    page.getByRole("navigation", { name: "Navigation" }).getByRole("link", { name: "Home" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.reload();
  await expect(page.getByRole("button", { name: "Language" })).toBeVisible();
});

test("switches the theme and keeps it", async ({ page }) => {
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Tema" }).click();
  await page.getByRole("menuitemradio", { name: "Oscuro" }).click();
  await expect(html).toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Tema" }).click();
  await expect(page.getByRole("menuitemradio", { name: "Oscuro" })).toBeChecked();
  await page.keyboard.press("Escape");

  // next-themes applies the stored choice before the first paint.
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the navigation in a drawer", async ({ page }) => {
    const drawer = page.getByRole("dialog", { name: "Menú" });
    await expect(page.getByRole("link", { name: "Inicio" })).toBeHidden();

    await sidebarToggle(page).click();
    await expect(drawer.getByRole("link", { name: "Inicio" })).toBeVisible();
    await drawer.getByRole("button", { name: "Cerrar menú" }).click();
    await expect(drawer).toBeHidden();

    // Following a link closes the drawer too.
    await sidebarToggle(page).click();
    await drawer.getByRole("link", { name: "Inicio" }).click();
    await expect(drawer).toBeHidden();
  });
});
