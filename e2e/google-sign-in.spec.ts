import { expect, type Page, test } from "@playwright/test";

test.use({ locale: "es-ES" });

// Inside <main>: Next.js keeps its own (empty) role="alert" route announcer at the end of <body>.
const notice = (page: Page) => page.getByRole("main").getByRole("alert");

// Google itself is never reached: tests check what Supabase is asked and where it would send the browser,
// then replay the answers Supabase sends back to /auth/callback. The real round trip is checked by hand (T-023).

test("sends the user to Google through Supabase, remembering the page they wanted", async ({
  page,
}) => {
  // Playwright cannot stop a redirect, so the Supabase step is answered here: it is asked for real, its
  // redirect to Google is read instead of followed, and the browser lands on a stand-in page.
  let authorizeUrl: URL | null = null;
  let googleUrl: URL | null = null;
  await page.route("http://127.0.0.1:54321/auth/v1/authorize?**", async (route) => {
    authorizeUrl = new URL(route.request().url());
    const response = await route.fetch({ maxRedirects: 0 });
    googleUrl = new URL(response.headers()["location"] ?? "about:blank");
    await route.fulfill({ contentType: "text/html", body: "<h1>Google</h1>" });
  });

  await page.goto("/login?next=%2Fsettings");
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await expect(page.getByRole("heading", { name: "Google" })).toBeVisible();

  const asked = authorizeUrl as URL | null;
  expect(asked?.searchParams.get("provider")).toBe("google");
  expect(asked?.searchParams.get("redirect_to")).toBe(
    "http://localhost:3100/auth/callback?next=%2Fsettings",
  );
  // PKCE: only this browser, which holds the verifier cookie, can turn the returned code into a session.
  expect(asked?.searchParams.get("code_challenge_method")).toBe("s256");

  const google = googleUrl as URL | null;
  expect(google?.origin).toBe("https://accounts.google.com");
  expect(google?.searchParams.get("redirect_uri")).toBe("http://127.0.0.1:54321/auth/v1/callback");
  expect(google?.searchParams.get("prompt")).toBe("select_account");
  expect(google?.searchParams.get("scope")).toContain("email");
});

test("explains that a Google account without an invitation cannot get in", async ({ page }) => {
  await page.goto(
    "/auth/callback?next=%2Fsettings&error=access_denied&error_code=signup_disabled" +
      "&error_description=Signups+not+allowed+for+this+instance",
  );

  await expect(page).toHaveURL(/\/login\?error=signupDisabled&next=%2Fsettings$/);
  await expect(notice(page)).toContainText("Lumbre funciona solo por invitación");
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
});

test("says so when the user cancels at Google", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied");

  await expect(page).toHaveURL(/\/login\?error=cancelled$/);
  await expect(notice(page)).toHaveText("Has cancelado el inicio de sesión con Google.");
});

test("refuses a code that is invalid or from another browser", async ({ page }) => {
  await page.goto("/auth/callback?code=not-a-real-code&next=%2F%2Fevil.example");

  await expect(page).toHaveURL(/\/login\?error=oauthFailed$/);
  await expect(notice(page)).toHaveText(
    "No se ha podido iniciar sesión con Google. Inténtalo de nuevo.",
  );
  // The user is still signed out.
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

test("ignores unknown error codes in the sign-in URL", async ({ page }) => {
  await page.goto("/login?error=%3Cscript%3E");
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
});
