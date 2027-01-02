import { expect, type Page, test } from "@playwright/test";

import { field } from "./support/fields";
import { withLocalDb } from "./support/local-db";
import { signIn, signOut } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

// The app runs with READING_BOOK_PROVIDER=fake (playwright.config.ts): a fixed catalogue, no network.
test.use({ locale: "es-ES" });

/** A 1×1 PNG, for the manual cover upload. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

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

/** Opened by its URL it is a page; from the library it is a dialog (reading-library.spec.ts). */
async function openAddBook(page: Page) {
  await page.goto("/apps/reading/add");
  await expect(page.getByRole("heading", { level: 1, name: "Añadir libro" })).toBeVisible();
}

async function search(page: Page, text: string) {
  await page.getByRole("searchbox", { name: "Título, autor o ISBN" }).fill(text);
}

const result = (page: Page, title: string) =>
  page.getByRole("main").getByRole("button", { name: new RegExp(`^${title}`) });

async function savedBooks(userId: string) {
  return withLocalDb(
    (sql) => sql<
      { title: string; authors: string[]; acquisition: string; priority: string; source: string }[]
    >`
      select title, authors, acquisition::text, priority::text, source::text
      from reading.books where user_id = ${userId} order by created_at
    `,
  );
}

async function savedReadings(userId: string) {
  return withLocalDb(
    (sql) => sql<
      {
        startedOn: string | null;
        endedOn: string | null;
        outcome: string | null;
        rating: number | null;
      }[]
    >`
      select started_on::text as "startedOn", ended_on::text as "endedOn", outcome::text, rating
      from reading.readings where user_id = ${userId}
    `,
  );
}

test("finds a book, reviews it and adds it to the library", async ({ page }) => {
  await openAddBook(page);
  await expect(page.getByText("Paso 1 de 2 · Busca el libro")).toBeVisible();

  await search(page, "bosque oscuro");
  await expect(page.getByRole("status").filter({ hasText: "1 resultado" })).toBeAttached();
  await expect(page.getByText("Cixin Liu · 2017 · 709 págs.")).toBeVisible();
  await result(page, "El bosque oscuro").click();

  await expect(page.getByText("Paso 2 de 2 · Revisa y completa")).toBeVisible();
  await expect(field(page, "Título")).toHaveValue("El bosque oscuro");
  await expect(field(page, "Autor")).toHaveValue("Cixin Liu");
  await expect(field(page, "Páginas")).toHaveValue("709");
  await field(page, "Saga").fill("Trilogía de los Tres Cuerpos");
  await field(page, "Nº").fill("2");
  await page.getByLabel("Procedencia").selectOption({ label: "Prestado" });
  await page.getByLabel("Prioridad").selectOption({ label: "Alta" });
  await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();

  await expect(page).toHaveURL(/\/apps\/reading\/books\/[0-9a-f-]+\?notice=added$/);
  await expect(page.getByRole("heading", { level: 1, name: "El bosque oscuro" })).toBeVisible();
  await expect(page.getByText("Libro añadido a tu biblioteca.")).toBeVisible();
  expect(await savedBooks(user.id)).toEqual([
    {
      title: "El bosque oscuro",
      authors: ["Cixin Liu"],
      acquisition: "borrowed",
      priority: "high",
      source: "google_books",
    },
  ]);
  expect(await savedReadings(user.id)).toEqual([]);
});

test("searches by ISBN and opens the book instead of adding it twice", async ({ page }) => {
  for (const attempt of ["added", "duplicate"]) {
    await openAddBook(page);
    await search(page, "978-84-9069-799-3");
    await result(page, "El bosque oscuro").click();
    await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();
    await expect(page).toHaveURL(new RegExp(`notice=${attempt}$`));
  }
  await expect(page.getByText("Este libro ya estaba en tu biblioteca.")).toBeVisible();
  expect(await savedBooks(user.id)).toHaveLength(1);
});

test("adds a book already read, with its dates and rating", async ({ page }) => {
  await openAddBook(page);
  await search(page, "cronica muerte");
  await result(page, "Crónica de una muerte anunciada").click();

  await page.getByLabel("Estado").selectOption({ label: "Ya lo he leído" });
  await field(page, "Empezado el").fill("2026-10-01");
  await field(page, "Terminado el").fill("2026-10-12");
  // The stars are the radio buttons' labels.
  await page.locator("label", { has: page.getByRole("radio", { name: "4 estrellas" }) }).click();
  await expect(page.getByRole("radio", { name: "4 estrellas" })).toBeChecked();
  await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();

  await expect(page.getByText("Libro añadido a tu biblioteca.")).toBeVisible();
  expect(await savedReadings(user.id)).toEqual([
    { startedOn: "2026-10-01", endedOn: "2026-10-12", outcome: "finished", rating: 4 },
  ]);
});

test("keeps the form and explains what to fix", async ({ page }) => {
  await openAddBook(page);
  await page.getByRole("button", { name: "Añadir a mano" }).click();
  await field(page, "Título").fill("Un libro sin autor");
  await page.getByLabel("Estado").selectOption({ label: "Ya lo he leído" });
  await field(page, "Empezado el").fill("2026-10-12");
  await field(page, "Terminado el").fill("2026-10-01");
  await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();

  await expect(page.getByText("Este campo es obligatorio.")).toBeVisible();
  await expect(page.getByText("No puede ser anterior a la fecha de inicio.")).toBeVisible();
  await expect(field(page, "Título")).toHaveValue("Un libro sin autor");
  await expect(field(page, "Autor")).toHaveAttribute("aria-invalid", "true");
  expect(await savedBooks(user.id)).toEqual([]);
});

test("adds a book by hand with its own cover, which only its owner can see", async ({ page }) => {
  await openAddBook(page);
  await search(page, "un libro que no existe");
  await expect(
    page.getByText("No hemos encontrado ningún libro. Prueba con otras palabras o añádelo a mano."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Añadir a mano" }).click();

  await field(page, "Título").fill("Cuaderno de bitácora");
  await field(page, "Autor").fill("Ana Pérez, Luis Gómez");
  await page
    .getByLabel("Añadir portada")
    .setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("button", { name: "Quitar portada" })).toBeVisible();
  await page.getByLabel("Estado").selectOption({ label: "Lo estoy leyendo" });
  await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Cuaderno de bitácora" })).toBeVisible();
  const cover = page.getByRole("main").locator("img");
  await expect(cover).toHaveJSProperty("naturalWidth", 1);
  const coverUrl = await cover.getAttribute("src");
  expect(coverUrl).toMatch(new RegExp(`^/apps/reading/covers/${user.id}/`));
  expect((await page.request.get(coverUrl!)).status()).toBe(200);
  expect(await savedBooks(user.id)).toMatchObject([
    { authors: ["Ana Pérez", "Luis Gómez"], source: "manual" },
  ]);
  expect(await savedReadings(user.id)).toMatchObject([{ endedOn: null, outcome: null }]);

  // Adding it again by hand asks first.
  await openAddBook(page);
  await page.getByRole("button", { name: "Añadir a mano" }).click();
  await field(page, "Título").fill("cuaderno de bitácora");
  await field(page, "Autor").fill("ana pérez");
  await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Ya tienes «Cuaderno de bitácora»" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Añadir igualmente" }).click();
  await expect(page.getByText("Libro añadido a tu biblioteca.")).toBeVisible();
  expect(await savedBooks(user.id)).toHaveLength(2);

  // Someone else cannot see the cover.
  const other = await createTestUser();
  try {
    await signOut(page);
    await signIn(page, other.email, other.password);
    await expect(page.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
    expect((await page.request.get(coverUrl!)).status()).toBe(404);
  } finally {
    await deleteTestUser(other);
  }
});

test("suggests the series from the title until the user types in it", async ({ page }) => {
  await openAddBook(page);
  await page.getByRole("button", { name: "Añadir a mano" }).click();
  await field(page, "Título").fill("Blackwater III. La Casa");
  await expect(field(page, "Saga")).toHaveValue("Blackwater");
  await expect(field(page, "Nº")).toHaveValue("3");
  await expect(page.getByText("Sugerida a partir del título.", { exact: false })).toBeVisible();

  // Once corrected, the title no longer changes it.
  await field(page, "Nº").fill("33");
  await field(page, "Título").fill("Blackwater IV. La Guerra");
  await expect(field(page, "Nº")).toHaveValue("33");
  await field(page, "Nº").fill("4");
  await field(page, "Autor").fill("Michael McDowell");
  await page.getByRole("button", { name: "Añadir a mi biblioteca" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Blackwater IV. La Guerra" }),
  ).toBeVisible();
  await expect(page.getByText("Blackwater · 4").first()).toBeVisible();
  // Reviewed while adding it: the book page does not ask.
  await expect(page.getByRole("group", { name: "Saga sugerida" })).toHaveCount(0);
});
