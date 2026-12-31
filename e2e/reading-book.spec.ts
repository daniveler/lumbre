import { expect, type Page, test } from "@playwright/test";

import { field } from "./support/fields";
import { seedBooks, withLocalDb } from "./support/local-db";
import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;
let bookId: string;

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

test.beforeEach(async ({ page }) => {
  user = await createTestUser();
  const ids = await seedBooks(user.id, [
    {
      title: "Crónica de una muerte anunciada",
      authors: ["Gabriel García Márquez"],
      genres: ["Novela"],
      synopsis: "Un narrador reconstruye las horas previas a un crimen.",
      acquisition: "library",
      lastActivityAt: daysAgo(1),
      readings: [
        { startedOn: "2019-03-03", endedOn: "2019-03-08", outcome: "finished", rating: 4 },
        { startedOn: "2026-12-02" },
      ],
    },
  ]);
  bookId = ids[0]!;
  await page.goto("/login");
  await signIn(page, user.email, user.password);
  await expect(page.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

const openBook = (page: Page) => page.goto(`/apps/reading/books/${bookId}`);
const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test("shows the book: status, readings newest first and the synopsis only on request", async ({
  page,
}) => {
  await page.goto("/apps/reading");
  await page
    .getByRole("link", { name: /Crónica de una muerte anunciada/ })
    .first()
    .click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Crónica de una muerte anunciada" }),
  ).toBeVisible();
  await expect(page.getByText("Leyendo · desde el 2 de diciembre de 2026")).toBeVisible();
  const readings = section(page, "Lecturas").getByRole("listitem");
  await expect(readings).toHaveText([
    /Segunda lectura · en curso.*Desde el 2 de diciembre de 2026/,
    /Primera lectura · 6 días.*3–8 de marzo de 2019/,
  ]);
  await expect(readings.nth(1).getByRole("img", { name: "4 de 5 estrellas" })).toBeVisible();

  const synopsis = page.getByText("Un narrador reconstruye");
  await expect(synopsis).toBeHidden();
  await page.locator("summary", { hasText: "Sinopsis" }).click();
  await expect(synopsis).toBeVisible();

  await page
    .getByRole("navigation", { name: "Secciones de la ficha" })
    .getByRole("link", { name: "Datos" })
    .click();
  await expect(page).toHaveURL(/#datos$/);
  await expect(page.getByRole("complementary", { name: "Datos" })).toContainText("Biblioteca");
});

test("writes notes in Markdown, previews them and keeps them encrypted", async ({ page }) => {
  await openBook(page);
  const notes = section(page, "Notas");
  await notes.getByRole("button", { name: "Añadir notas" }).click();
  await notes.getByLabel("Notas en Markdown").fill("# Personajes\n\n- Santiago **Nasar**");
  await notes.getByRole("button", { name: "Vista previa" }).click();
  await expect(notes.getByRole("heading", { name: "Personajes" })).toBeVisible();
  await notes.getByRole("button", { name: "Guardar" }).click();

  await expect(notes.getByRole("button", { name: "Editar" })).toBeVisible();
  await page.reload();
  await expect(section(page, "Notas").getByRole("heading", { name: "Personajes" })).toBeVisible();
  await expect(section(page, "Notas").locator("strong", { hasText: "Nasar" })).toBeVisible();

  const [stored] = await withLocalDb(
    (sql) => sql<{ notes_enc: string }[]>`select notes_enc from reading.books where id = ${bookId}`,
  );
  expect(stored!.notes_enc).not.toContain("Personajes");
});

test("adds, edits and deletes quotes, encrypted", async ({ page }) => {
  await openBook(page);
  const quotes = section(page, "Citas");
  await quotes.getByRole("button", { name: "Añadir cita" }).click();
  await field(page, "Página").fill("0");
  await quotes.getByRole("button", { name: "Guardar" }).click();
  await expect(quotes.getByText("Este campo es obligatorio.")).toBeVisible();
  await expect(quotes.getByText("Revisa este valor.")).toBeVisible();

  await field(page, "Cita", { exact: true }).fill("Nunca hubo una muerte más anunciada.");
  await field(page, "Página").fill("63");
  await quotes.getByRole("button", { name: "Guardar" }).click();
  await expect(quotes.getByRole("listitem")).toHaveText([
    /«Nunca hubo una muerte más anunciada\.».*Página 63/,
  ]);
  await expect(page.getByRole("link", { name: "Citas · 1" })).toBeVisible();

  const [stored] = await withLocalDb(
    (sql) =>
      sql<{ text_enc: string }[]>`select text_enc from reading.quotes where book_id = ${bookId}`,
  );
  expect(stored!.text_enc).not.toContain("anunciada");

  await quotes.getByRole("button", { name: "Editar la cita" }).click();
  await field(page, "Página").fill("64");
  await quotes.getByRole("button", { name: "Guardar" }).click();
  await expect(quotes.getByText("Página 64")).toBeVisible();

  await quotes.getByRole("button", { name: "Borrar la cita" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(quotes.getByText("Aún no has guardado ninguna cita.")).toBeVisible();
});

test("edits the book's details", async ({ page }) => {
  await openBook(page);
  await page.getByRole("button", { name: "Editar datos" }).click();
  const panel = page.getByRole("dialog", { name: "Editar datos del libro" });
  await panel.getByLabel("Título", { exact: true }).fill("");
  await panel.getByLabel("ISBN").fill("123");
  await panel.getByRole("button", { name: "Guardar" }).click();
  await expect(panel.getByText("Este campo es obligatorio.")).toBeVisible();
  await expect(panel.getByText("Revisa este valor.")).toBeVisible();

  await panel.getByLabel("Título", { exact: true }).fill("Crónica de una muerte");
  await panel.getByLabel("ISBN").fill("978-84-9759-243-7");
  await panel.getByLabel("Procedencia").selectOption({ label: "Comprado" });
  await panel.getByLabel("Saga").fill("Macondo");
  await panel.getByLabel("Nº").fill("2");
  await panel.getByRole("button", { name: "Guardar" }).click();

  await expect(panel).toBeHidden();
  await expect(
    page.getByRole("heading", { level: 1, name: "Crónica de una muerte" }),
  ).toBeVisible();
  await expect(page.getByText("Macondo · 2").first()).toBeVisible();
  const details = page.getByRole("complementary", { name: "Datos" });
  await expect(details).toContainText("Comprado");
  await expect(details).toContainText("9788497592437");
});

test("deletes the book after confirming, and goes back to the library", async ({ page }) => {
  await openBook(page);
  await page.getByRole("button", { name: "Más acciones" }).click();
  await page.getByRole("menuitem", { name: "Eliminar libro" }).click();
  const confirm = page.getByRole("alertdialog", {
    name: "¿Eliminar «Crónica de una muerte anunciada»?",
  });
  await confirm.getByRole("button", { name: "Cancelar" }).click();
  await expect(confirm).toBeHidden();

  await page.getByRole("button", { name: "Más acciones" }).click();
  await page.getByRole("menuitem", { name: "Eliminar libro" }).click();
  await confirm.getByRole("button", { name: "Eliminar" }).click();

  await expect(page).toHaveURL(/\/apps\/reading$/);
  await expect(page.getByRole("heading", { name: "Tu biblioteca está vacía" })).toBeVisible();
  const [row] = await withLocalDb(
    (sql) =>
      sql<
        { count: number }[]
      >`select count(*)::int as count from reading.readings where book_id = ${bookId}`,
  );
  expect(row!.count).toBe(0);
});

test("another user's book, or a made-up id, is not found", async ({ page }) => {
  const other = await createTestUser();
  try {
    const [othersBook] = await seedBooks(other.id, [{ title: "Ajeno", authors: ["Otra persona"] }]);
    for (const id of [othersBook, "not-a-uuid"]) {
      await page.goto(`/apps/reading/books/${id}`);
      await expect(page.getByRole("heading", { name: "Ajeno" })).toBeHidden();
      await expect(page.getByText(/no existe|no encontrad|404/i).first()).toBeVisible();
    }
  } finally {
    await deleteTestUser(other);
  }
});
