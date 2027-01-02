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

test("starts, finishes and reads a book again", async ({ page }) => {
  const [newBook] = await seedBooks(user.id, [{ title: "Pedro Páramo", authors: ["Juan Rulfo"] }]);
  await page.goto(`/apps/reading/books/${newBook}`);
  const today = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Madrid",
  }).format(new Date());

  await page.getByRole("button", { name: "Empezar a leer" }).click();
  await page
    .getByRole("dialog", { name: "Empezar a leer" })
    .getByRole("button", { name: "Guardar" })
    .click();
  await expect(page.getByText(`Leyendo · desde el ${today}`)).toBeVisible();

  await page.getByRole("button", { name: "Terminar", exact: true }).click();
  const finish = page.getByRole("dialog", { name: "Terminar la lectura" });
  await finish.locator("label", { hasText: "5 estrellas" }).click();
  await finish.getByLabel("Reseña").fill("Breve y **enorme**.");
  await finish.getByRole("button", { name: "Guardar" }).click();
  await expect(finish).toBeHidden();
  await expect(page.getByText(`Terminado el ${today}`)).toBeVisible();
  const readings = section(page, "Lecturas").getByRole("listitem");
  await expect(readings).toHaveText([/Primera lectura · 1 día.*Breve y enorme\./]);
  await expect(readings.locator("strong", { hasText: "enorme" })).toBeVisible();
  const [stored] = await withLocalDb(
    (sql) =>
      sql<
        { review_enc: string }[]
      >`select review_enc from reading.readings where book_id = ${newBook!}`,
  );
  expect(stored!.review_enc).not.toContain("enorme");

  await page.getByRole("button", { name: "Volver a leer" }).click();
  await page
    .getByRole("dialog", { name: "Volver a leer" })
    .getByRole("button", { name: "Guardar" })
    .click();
  await expect(readings.first()).toHaveText(/Segunda lectura · en curso/);
  await expect(page.getByRole("button", { name: "Terminar", exact: true })).toBeVisible();
});

test("adds an earlier reading, edits one and deletes one", async ({ page }) => {
  await openBook(page);
  await page.getByRole("button", { name: "Añadir una lectura anterior" }).click();
  const past = page.getByRole("dialog", { name: "Añadir una lectura anterior" });
  await past.getByLabel("Empezado el").fill("2010-05-20");
  await past.getByLabel("Terminado el").fill("2010-05-01");
  await past.getByRole("button", { name: "Guardar" }).click();
  await expect(past.getByText("No puede ser anterior a la fecha de inicio.")).toBeVisible();
  await past.getByLabel("Terminado el").fill("2010-05-30");
  await past.getByRole("button", { name: "Guardar" }).click();
  await expect(past).toBeHidden();

  const readings = section(page, "Lecturas").getByRole("listitem");
  await expect(readings).toHaveText([
    /Tercera lectura · en curso/,
    /Segunda lectura · 6 días/,
    /Primera lectura · 11 días/,
  ]);

  await readings.nth(1).getByRole("button", { name: "Editar la lectura" }).click();
  const edit = page.getByRole("dialog", { name: "Editar la lectura" });
  await edit.locator("label", { hasText: "2 estrellas" }).click();
  await edit.getByRole("button", { name: "Guardar" }).click();
  await expect(readings.nth(1).getByRole("img", { name: "2 de 5 estrellas" })).toBeVisible();

  await readings.nth(2).getByRole("button", { name: "Borrar la lectura" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(readings).toHaveCount(2);
});

test("changes and removes the cover from the details panel", async ({ page }) => {
  const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  await openBook(page);
  const cover = page.getByRole("main").locator("header img");
  await expect(cover).toHaveCount(0);

  await page.getByRole("button", { name: "Editar datos" }).click();
  const panel = page.getByRole("dialog", { name: "Editar datos del libro" });
  await panel
    .getByLabel("Añadir portada")
    .setInputFiles({ name: "c.png", mimeType: "image/png", buffer: PNG });
  await panel.getByRole("button", { name: "Guardar" }).click();
  await expect(panel).toBeHidden();
  await expect(cover).toHaveJSProperty("naturalWidth", 1);
  const firstUrl = await cover.getAttribute("src");

  await page.getByRole("button", { name: "Editar datos" }).click();
  await panel.getByRole("button", { name: "Quitar portada" }).click();
  await panel.getByRole("button", { name: "Guardar" }).click();
  await expect(panel).toBeHidden();
  await expect(cover).toHaveCount(0);
  // The old file is gone from Storage too.
  expect((await page.request.get(firstUrl!)).status()).toBe(404);
});

test("abandons a book, keeping the review written while reading it", async ({ page }) => {
  const [newBook] = await seedBooks(user.id, [
    { title: "Ulises", authors: ["James Joyce"], readings: [{ startedOn: "2026-10-01" }] },
  ]);
  await page.goto(`/apps/reading/books/${newBook}`);
  const readings = section(page, "Lecturas").getByRole("listitem");
  await readings.first().getByRole("button", { name: "Editar la lectura" }).click();
  const edit = page.getByRole("dialog", { name: "Editar la lectura" });
  await edit.getByLabel("Reseña").fill("Va muy lento.");
  await edit.getByRole("button", { name: "Guardar" }).click();
  await expect(edit).toBeHidden();

  await page.getByRole("button", { name: "Abandonar" }).click();
  const abandon = page.getByRole("dialog", { name: "Abandonar la lectura" });
  // An abandoned reading has no stars; ending it keeps the review it had.
  await expect(abandon.getByText("5 estrellas")).toHaveCount(0);
  await expect(abandon.getByLabel("Reseña")).toHaveValue("Va muy lento.");
  await abandon.getByLabel("Abandonado el").fill("2026-09-30");
  await abandon.getByRole("button", { name: "Guardar" }).click();
  await expect(abandon.getByText("No puede ser anterior a la fecha de inicio.")).toBeVisible();
  await abandon.getByLabel("Abandonado el").fill("2026-12-20");
  await abandon.getByRole("button", { name: "Guardar" }).click();
  await expect(abandon).toBeHidden();

  await expect(page.getByText("Abandonado", { exact: true })).toBeVisible();
  await expect(readings).toHaveText([/Primera lectura · abandonada.*Va muy lento\./]);
  await expect(page.getByRole("button", { name: "Volver a leer" })).toBeVisible();
  const [stored] = await withLocalDb(
    (sql) =>
      sql<{ outcome: string; ended_on: string; rating: number | null }[]>`
        select outcome, ended_on::text, rating from reading.readings where book_id = ${newBook!}`,
  );
  expect(stored).toEqual({ outcome: "abandoned", ended_on: "2026-12-20", rating: null });
});

test('a book without activity shows as abandoned until "Sigo leyéndolo"', async ({ page }) => {
  const [staleBook] = await seedBooks(user.id, [
    {
      title: "La montaña mágica",
      authors: ["Thomas Mann"],
      lastActivityAt: daysAgo(250),
      readings: [{ startedOn: "2026-03-01" }],
    },
  ]);
  await page.goto(`/apps/reading/books/${staleBook}`);
  await expect(page.getByText("Abandonado", { exact: true })).toBeVisible();
  await expect(section(page, "Lecturas").getByText(/sin actividad desde el/)).toBeVisible();

  await page.getByRole("button", { name: "Sigo leyéndolo" }).click();
  await expect(page.getByText("Leyendo · desde el 1 de marzo de 2026")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sigo leyéndolo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Terminar", exact: true })).toBeVisible();
});

test("asks about the series the title suggests, and keeps the answer", async ({ page }) => {
  const [dique, radiantes, watchmen] = await seedBooks(user.id, [
    { title: "Blackwater II. El Dique", authors: ["Michael McDowell"] },
    {
      title: "Palabras Radiantes. El Archivo de las Tormentas (II)",
      authors: ["Brandon Sanderson"],
    },
    { title: "Watchmen. Parte 1", authors: ["Alan Moore"] },
  ]);
  const prompt = page.getByRole("group", { name: "Saga sugerida" });
  const series = () =>
    withLocalDb(
      (sql) => sql<{ title: string; series_name: string | null; series_confirmed: boolean }[]>`
        select title, series_name, series_confirmed from reading.books
        where user_id = ${user.id} and id in ${sql([dique!, radiantes!, watchmen!])} order by title`,
    );

  await page.goto(`/apps/reading/books/${dique}`);
  await expect(prompt).toHaveText(/¿Es el nº 2 de la saga «Blackwater»\?/);
  await prompt.getByRole("button", { name: "Sí" }).click();
  await expect(prompt).toHaveCount(0);
  await expect(page.getByText("Blackwater · 2").first()).toBeVisible();

  await page.goto(`/apps/reading/books/${radiantes}`);
  await expect(prompt).toHaveText(/¿Es el nº 2 de la saga «El Archivo de las Tormentas»\?/);
  await prompt.getByRole("button", { name: "Corregir" }).click();
  const dialog = page.getByRole("dialog", { name: "Saga" });
  await expect(dialog.getByLabel("Nº")).toHaveValue("2");
  await dialog.getByLabel("Saga").fill("");
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog.getByText("Este campo es obligatorio.")).toBeVisible();
  await dialog.getByLabel("Saga").fill("The Stormlight Archive");
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("The Stormlight Archive · 2").first()).toBeVisible();
  await expect(prompt).toHaveCount(0);

  await page.goto(`/apps/reading/books/${watchmen}`);
  await prompt.getByRole("button", { name: "No es de una saga" }).click();
  await expect(prompt).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Watchmen. Parte 1" })).toBeVisible();
  await expect(prompt).toHaveCount(0);

  expect(await series()).toEqual([
    { title: "Blackwater II. El Dique", series_name: "Blackwater", series_confirmed: true },
    {
      title: "Palabras Radiantes. El Archivo de las Tormentas (II)",
      series_name: "The Stormlight Archive",
      series_confirmed: true,
    },
    { title: "Watchmen. Parte 1", series_name: null, series_confirmed: true },
  ]);
});
