# 0006. Module contract and home previews

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Adding a new app must not require changes to the home page or the shell. The home shows a preview per app with
"slides" that rotate every few seconds. Some apps need 2FA, data export/import and, later, scheduled jobs.

## Decision

Each module exports a `ModuleDefinition` (`src/core/modules/types.ts`):

```ts
interface ModuleDefinition {
  id: string;
  nameKey: string; // i18n key
  icon: LucideIcon;
  basePath: `/apps/${string}`;
  requiresMfa: boolean; // finance modules
  preview?: { getSlides(ctx): Promise<PreviewSlide[]>; Slide: ComponentType };
  dataPort?: {
    export(userId): Promise<VersionedExport>;
    import(userId, data): Promise<ImportReport>;
  };
  jobs?: ScheduledJob[]; // reserved, not implemented yet
}
```

- `src/registry` lists the modules. Users enable and order modules (`core.user_modules`).
- The home calls `getSlides` on the server for each enabled module and renders a client `PreviewCarousel`:
  interval from the user's settings (default 8 s), pause on hover/focus, manual navigation, respects
  `prefers-reduced-motion`.
- Export/import uses a versioned JSON format per module (plus files in a ZIP where needed).

### Implementation notes (T-030)

The contract in `src/core/modules/types.ts` refines the sketch above:

- **No `nameKey`.** The module `id` is also its folder, its URL segment (`basePath` must be `/apps/<id>`) and its
  message namespace, and every module catalog has a `name` key (`t("<id>.name")`). `assertValidModules` checks
  ids and paths when the registry loads; `src/registry/modules.test.ts` checks each module's catalogs (same keys
  in every locale, `name` present, no empty strings, no clash with core namespaces).
- **Catalogs travel with the definition** (`messages: { es, en }` loaders), so the registry list is the only
  place to touch when adding a module: messages, sidebar and page guards all derive from `installedModules`.
- **Previews return rendered slides** (`getSlides(context) → { key, label, content: ReactNode }[]`) instead of
  data plus a `Slide` component. Each module keeps its slide types private, and a heterogeneous list of
  definitions type-checks without generics.
- `jobs` is left out until the jobs system exists (T-106).
- **Enabled modules:** `resolveUserModules` (pure, tested) applies `core.user_modules`: disabled modules are
  hidden; configured ones follow the user's `position`; modules with no row are enabled and come after them in
  registry order, so a new app appears without a data migration. `getEnabledModules` (registry, cached per
  request) feeds the sidebar's "Apps" group, which streams in behind `<Suspense>`.
- **Page guard:** a module's route calls `requireEnabledModule(id)`, which answers "not found" for a disabled
  app. The shell has its own translated `not-found.tsx`, so the sidebar stays.
- `getCurrentUser` is cached per request with React `cache`, since the shell, the sidebar and the page all need
  the user.

### Implementation notes (T-035)

- The home calls each enabled module's `preview.getSlides` on the server, one card per module, each behind its
  own `<Suspense>`. `loadSlides` turns a failure into that card's error state (logged), so one broken module
  never takes the home page down; slides repeating a `key` are dropped.
- A module's slides do not know whether they sit in the featured or in a compact card: the slide area is a CSS
  container, and modules adapt with container queries (`@md:` …). The contract stays `{ key, label, content }`.
- Layout, featured app and states: `docs/specs/home-previews.md`.

### Implementation notes (T-054)

- An app's settings live inside the app, not in the shell's Settings page: the contract has an optional
  `settingsPath`, which `assertValidModules` keeps under the app's `basePath`. The app's own header links to it
  with a gear, and Settings → Apps shows a gear next to each enabled app that has one, so both places lead there.
- Each module stores its settings in its own schema (Reading: `reading.settings`), read with defaults while the
  user has no row, so a new setting needs no data migration.

## Alternatives considered

- **Home page knows each app's data** — couples the shell to every module.
- **Previews fetched by the client from per-module APIs** — more requests and loading states for no benefit inside
  a monolith.

## Consequences

- New modules plug in by adding a definition to the registry.
- The contract is typed, so a missing preview or wrong flag fails at compile time.
