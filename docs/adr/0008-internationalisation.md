# 0008. Internationalisation with next-intl

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The interface must be in Spanish by default, also available in English, and open to more languages without code
changes.

## Decision

- **next-intl**, without locale prefixes in URLs (private app): the locale comes from the user's profile, mirrored in
  a cookie; Spanish is the default.
- Messages are split by owner: `src/core/i18n/messages/{es,en}.json` and `src/modules/<name>/i18n/{es,en}.json`,
  merged at load time. Adding a language means adding files.
- Dates, numbers and currencies are formatted with `Intl` through next-intl formatters.

### Implementation notes (T-027)

- Locale resolution (`core/i18n/locale.ts`): `lumbre-locale` cookie → best `Accept-Language` match → `es`.
  The profile → cookie sync happens when the user changes language (T-029/T-031).
- The next-intl request config lives in `src/registry/i18n-request.ts` because it merges module catalogs, and only
  the registry may know the modules. Module messages are namespaced by module id; a clash throws.
- Message keys are type-checked (`AppConfig` in `src/registry/next-intl.d.ts`); a test keeps every locale's keys
  identical to Spanish.
- **Cache Components trade-off:** a cookie-based locale makes `<html lang>` and every string request-dependent, so
  the root layout exports `instant = false` and all routes render per request. Accepted: the app is private and
  every page depends on the signed-in user anyway. Per-user data can still be cached with `use cache` keyed by
  user id. Revisit (e.g. a `[locale]` root param) only if a public, prerenderable section appears.

### Implementation notes (T-029)

- The top bar's language menu calls the `setLocale` Server Action, which validates the locale and writes the
  cookie (one year, `httpOnly`, `SameSite=Lax`); Next.js re-renders the page in the new language in the same round
  trip. Languages are listed by their own name (`Intl.DisplayNames`), so no catalog entry is needed per language.
- Saving the language in the profile, so it follows the user across devices, comes with Settings (T-031).

### Implementation notes (T-031)

- The profile (`core.profiles.locale`) is the source of truth; the cookie mirrors it. `setLocale` (top bar and
  Settings) saves both. At sign-in the profile language is written to the cookie, so a user who chose English on
  one device gets English on the next even with a Spanish browser. If the profile cannot be read, sign-in goes on
  with the browser's language.
- With a session, the request config reads the language straight from the profile (`getSessionUser` +
  `getProfileSettings`, both cached per request), so a change made on another device shows at the next page load
  without signing in again. The cookie is the fallback for pages without a session (e.g. the sign-in page after
  signing out) and for when the profile cannot be read. (A first version only synced the cookie at sign-in, so
  an already signed-in device kept the old language.)
- Reading the session in the request config makes every page wait for request data outside `<Suspense>`, and
  Next.js's default dev-only instant-navigation validation then warned on every page. `next.config.ts` sets
  `experimental.instantInsights.validationLevel = "manual-warning"`: only segments that export `instant = true`
  are validated. A page that must navigate instantly can opt in later.

## Alternatives considered

- **Locale-prefixed routes (`/es/...`)** — useful for public, indexable sites; not needed here.
- **Hand-made dictionary helper** — no pluralisation, formatting or type safety.

## Consequences

- No hard-coded UI strings in components; reviews check for them.
- The public demo can switch language from the topbar like the real app.
