import { expect, test } from "@playwright/test";

import { seedBooks, setProfileLocale, setUserModule } from "./support/local-db";
import { signIn } from "./support/sign-in";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

test.use({ locale: "es-ES" });

let user: TestUser;

test.beforeEach(async () => {
  user = await createTestUser();
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

test("features the user's app and opens it from its card", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(page.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
  const card = page.getByRole("main").locator('[data-slot="card"]', {
    has: page.getByRole("heading", { level: 2, name: "Lecturas" }),
  });
  // An empty library has nothing to preview: the card says so instead of showing an empty box.
  await expect(card.getByText("Todavía no hay nada que mostrar aquí.")).toBeVisible();
  // With a single app there is nothing else to list.
  await expect(page.getByRole("region", { name: "Otras apps" })).toHaveCount(0);

  await card.getByRole("link", { name: "Abrir Lecturas" }).click();
  await expect(page).toHaveURL(/\/apps\/reading$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lecturas" })).toBeVisible();
});

test("previews the books being read, the last one finished and the next one", async ({ page }) => {
  const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
  const isoDay = (date: Date) => date.toISOString().slice(0, 10);
  await seedBooks(user.id, [
    {
      title: "Crónica de una muerte anunciada",
      authors: ["Gabriel García Márquez"],
      readings: [{ startedOn: isoDay(daysAgo(12)) }],
    },
    {
      title: "Frankenstein",
      authors: ["Mary Shelley"],
      readings: [
        { startedOn: "2026-01-02", endedOn: "2026-02-10", outcome: "finished", rating: 4 },
      ],
    },
    { title: "Dune", authors: ["Frank Herbert"], priority: "low" },
    { title: "Solaris", authors: ["Stanisław Lem"], priority: "high" },
  ]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  const card = page.getByRole("main").locator('[data-slot="card"]', {
    has: page.getByRole("heading", { level: 2, name: "Lecturas" }),
  });
  const slide = card.getByRole("group", { name: /^\d de \d: / });
  await expect(slide).toHaveAccessibleName(/Leyendo ahora/);
  await expect(slide.getByRole("link", { name: "Crónica de una muerte anunciada" })).toBeVisible();
  // Twelve days ago, counted where the user lives; the test runs well away from midnight.
  await expect(slide.getByText(/^Empezado hace 1[123] días$/)).toBeVisible();

  await card.getByRole("button", { name: /Último terminado/ }).click();
  await expect(slide.getByRole("link", { name: "Frankenstein" })).toBeVisible();
  await expect(slide.getByRole("img", { name: "4 de 5 estrellas" })).toBeVisible();
  await expect(slide.getByText(/^Terminado el 10 de febrero/)).toBeVisible();

  await card.getByRole("button", { name: /Siguiente en la lista/ }).click();
  await expect(slide.getByText("Prioridad alta")).toBeVisible();
  await slide.getByRole("link", { name: "Solaris" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Solaris" })).toBeVisible();
});

test("without enabled apps, leads to the apps section of Settings", async ({ page }) => {
  await setUserModule(user.id, "reading", { enabled: false });
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(
    page.getByRole("heading", { level: 2, name: "No tienes ninguna app activada" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Elegir apps" }).click();
  await expect(page).toHaveURL(/\/settings#apps$/);
  await expect(page.getByRole("region", { name: "Apps" })).toBeInViewport();
});

test("is in the language of the user's profile", async ({ page }) => {
  await setProfileLocale(user.id, "en");
  await page.goto("/login");
  await signIn(page, user.email, user.password);

  await expect(page.getByRole("heading", { level: 1, name: "Home" })).toBeVisible();
  await expect(page.getByText("Nothing to show here yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Reading" })).toBeVisible();
});
