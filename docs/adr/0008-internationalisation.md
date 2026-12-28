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

## Alternatives considered

- **Locale-prefixed routes (`/es/...`)** — useful for public, indexable sites; not needed here.
- **Hand-made dictionary helper** — no pluralisation, formatting or type safety.

## Consequences

- No hard-coded UI strings in components; reviews check for them.
- The public demo can switch language from the topbar like the real app.
