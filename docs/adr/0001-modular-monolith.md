# 0001. Modular monolith with enforced module boundaries

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Lumbre hosts up to ~10 small apps written by one developer, for one user today and possibly a few invited users
later. The apps share authentication, layout and a home page that shows a live preview of each app. Two of them
handle personal finance data.

## Decision

One Next.js project and one deployment, organised as a **modular monolith**:

- `src/app` — thin route files that delegate to core or modules.
- `src/core` — cross-cutting code (auth, db client, crypto, i18n, module contract, shell UI).
- `src/modules/<name>` — one folder per app with its own tables (Postgres schema), domain logic, data access,
  integrations, server actions, UI, preview and translations.
- `src/registry` — the only place that lists the modules and wires them into the app.

Boundaries are enforced with `eslint-plugin-boundaries`: a module may import `core`, `components`, `lib` and
itself, never another module; `core` never imports modules. Modules do not share tables.

Ports and adapters (hexagonal style) are used **only** where real variability exists: `RecommendationEngine`
(rules now, AI later), `BookProvider` (Google Books, Open Library, fake) and `Cipher`.

## Alternatives considered

- **One deployment per app (micro-frontends)** — shared login across domains, previews over the network, N times the
  hosting and CI for a single developer. Too much operational cost for the size of the project.
- **Code colocated inside `app/`** — idiomatic Next.js but weak isolation between apps and scattered DB schemas.
- **Layered by technical type** — each app's code spread over many folders; does not scale to 10 apps.
- **Monorepo with one package per module** — strongest isolation, but much more configuration than a single
  deployable app needs, and a risk for the two-week first milestone.
- **Full hexagonal architecture in every module** — a lot of boilerplate for CRUD-heavy apps.

## Consequences

- Shared session, layout and previews are plain function calls; hosting fits free tiers.
- A bad deploy affects every app; mitigated by gated CI/CD (ADR 0010).
- Extracting a module into its own service later is feasible because it owns its tables and has no imports from
  other modules.
