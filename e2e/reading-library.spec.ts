import { expect, type Page, test } from "@playwright/test";

import { seedBooks } from "./support/local-db";
import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

// The app runs with READING_BOOK_PROVIDER=fake (playwright.config.ts).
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

/** A small library covering every status. */
async function seedLibrary() {
  await seedBooks(user.id, [
    {
      title: "Crónica de una muerte anunciada",
      authors: ["Gabriel García Márquez"],
      lastActivityAt: daysAgo(1),
      readings: [{ startedOn: "2026-12-02" }],
    },
    {
      title: "Blackwater I. La riada",
      authors: ["Michael McDowell"],
      genres: ["Terror"],
      seriesName: "Blackwater",
      seriesNumber: 1,
      lastActivityAt: daysAgo(30),
      readings: [
        { startedOn: "2026-11-01", endedOn: "2026-11-28", outcome: "finished", rating: 5 },
      ],
    },
    {
      title: "Frankenstein",
      authors: ["Mary Shelley"],
      genres: ["Terror"],
      acquisition: "library",
      lastActivityAt: daysAgo(400),
      readings: [{ endedOn: "2025-08-14", outcome: "finished", rating: 4 }],
    },
    {
      title: "El bosque oscuro",
      authors: ["Cixin Liu"],
      priority: "high",
      lastActivityAt: daysAgo(10),
    },
    {
      // An open reading without activity for over 6 months shows as abandoned.
      title: "Necronomicón",
      authors: ["H. P. Lovecraft"],
      lastActivityAt: daysAgo(300),
      readings: [{ startedOn: "2025-01-10" }],
    },
  ]);
}

const books = (page: Page) =>
  page.getByRole("region", { name: "Tu biblioteca" }).getByRole("list").first().getByRole("link");
const filters = (page: Page) => page.getByRole("complementary", { name: "Filtros" });

test("an empty library leads to adding the first book", async ({ page }) => {
  await page.goto("/apps/reading");
  await expect(
    page.getByRole("heading", { level: 2, name: "Tu biblioteca está vacía" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Añadir tu primer libro" }).click();
  await expect(page.getByRole("dialog", { name: "Añadir libro" })).toBeVisible();
});

test("shows what is being read on top and the rest below, with each status", async ({ page }) => {
  await seedLibrary();
  await page.goto("/apps/reading");

  const now = page.getByRole("region", { name: "Leyendo ahora" });
  await expect(now.getByRole("link")).toHaveCount(1);
  await expect(now.getByRole("link")).toContainText("Desde el 2 de diciembre de 2026");

  await expect(page.getByRole("status").filter({ hasText: "4 libros" })).toBeVisible();
  await expect(books(page)).toHaveText([
    /El bosque oscuro.*Prioridad alta/,
    /Blackwater I\. La riada.*Michael McDowell · Blackwater 1.*Terminado/,
    /Necronomicón.*Abandonado/,
    /Frankenstein.*Terminado/,
  ]);
  await expect(books(page).nth(1).getByRole("img", { name: "5 de 5 estrellas" })).toBeVisible();

  const status = filters(page).getByRole("group", { name: "Estado" });
  await expect(status.getByRole("button")).toHaveText([
    "Todos5",
    "Leyendo1",
    "Pendientes1",
    "Terminados2",
    "Abandonados1",
  ]);
});

test("filters and sorts, keeping the choice in the URL", async ({ page }) => {
  await seedLibrary();
  await page.goto("/apps/reading");

  await filters(page)
    .getByRole("button", { name: /^Terminados/ })
    .click();
  await expect(books(page)).toHaveCount(2);
  await page.getByRole("combobox", { name: "Ordenar" }).selectOption({ label: "Valoración" });
  await expect(books(page).first()).toContainText("Blackwater I. La riada");
  await filters(page).getByRole("checkbox", { name: "Biblioteca" }).check();
  await expect(books(page)).toHaveText([/Frankenstein/]);
  await expect(page).toHaveURL(/status=finished/);
  await expect(page).toHaveURL(/acq=library/);

  await page.reload();
  await expect(books(page)).toHaveText([/Frankenstein/]);
  await expect(filters(page).getByRole("button", { name: /^Terminados/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await filters(page).getByRole("button", { name: "Quitar filtros" }).click();
  await filters(page).getByRole("searchbox", { name: "Buscar" }).fill("lovecraft");
  await expect(books(page)).toHaveText([/Necronomicón/]);
  await filters(page).getByRole("combobox", { name: "Año leído" }).selectOption("2025");
  await expect(page.getByText("Ningún libro coincide con estos filtros.")).toBeVisible();
});

test("a very long title never makes the page wider than the screen", async ({ page }) => {
  await seedBooks(user.id, [
    {
      title:
        "El problema de los tres cuerpos (Edición ilustrada) / The Three-Body Problem (Illustrated Edition)",
      authors: ["Cixin Liu"],
    },
  ]);
  await page.goto("/apps/reading");
  await expect(books(page)).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expect(page.getByRole("link", { name: "Añadir libro" })).toBeInViewport();
});

test("switches to a grid of covers and remembers it on this device", async ({ page }) => {
  await seedLibrary();
  await page.goto("/apps/reading");
  await page.getByRole("button", { name: "Cuadrícula" }).click();
  await expect(page.getByRole("button", { name: "Cuadrícula" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  await expect(page.getByRole("button", { name: "Cuadrícula" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(books(page)).toHaveCount(4);
});

test("adds a book in a dialog over the library and shows it there", async ({ page }) => {
  await seedLibrary();
  await page.goto("/apps/reading");
  await page.getByRole("link", { name: "Añadir libro" }).click();

  const dialog = page.getByRole("dialog", { name: "Añadir libro" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/apps\/reading\/add$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/apps\/reading$/);

  await page.getByRole("link", { name: "Añadir libro" }).click();
  await dialog.getByRole("searchbox", { name: "Título, autor o ISBN" }).fill("mcdowell dique");
  await dialog.getByRole("button", { name: /Blackwater II\. El dique/ }).click();
  await dialog.getByRole("button", { name: "Añadir a mi biblioteca" }).click();
  await expect(page.getByText("Libro añadido a tu biblioteca.")).toBeVisible();
  await expect(dialog).toBeHidden();

  await page.getByRole("link", { name: "Biblioteca", exact: true }).click();
  await expect(books(page).first()).toContainText("Blackwater II. El dique");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("filters with the status select and the filters sheet", async ({ page }) => {
    await seedLibrary();
    await page.goto("/apps/reading");
    await page
      .getByRole("combobox", { name: "Tu biblioteca" })
      .selectOption({ label: "Terminados · 2" });
    await expect(books(page)).toHaveCount(2);

    await page.getByRole("button", { name: "Filtros" }).click();
    const sheet = page.getByRole("dialog", { name: "Filtros" });
    await sheet.getByRole("combobox", { name: "Autor" }).selectOption("Mary Shelley");
    await sheet.getByRole("button", { name: "Ver 1 libro" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Filtros (1)" })).toBeVisible();
    await expect(books(page)).toHaveText([/Frankenstein/]);
  });
});
