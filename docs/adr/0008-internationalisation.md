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

## Alternatives considered

- **Locale-prefixed routes (`/es/...`)** — useful for public, indexable sites; not needed here.
- **Hand-made dictionary helper** — no pluralisation, formatting or type safety.

## Consequences

- No hard-coded UI strings in components; reviews check for them.
- The public demo can switch language from the topbar like the real app.
