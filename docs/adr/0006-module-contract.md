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

## Alternatives considered

- **Home page knows each app's data** — couples the shell to every module.
- **Previews fetched by the client from per-module APIs** — more requests and loading states for no benefit inside
  a monolith.

## Consequences

- New modules plug in by adding a definition to the registry.
- The contract is typed, so a missing preview or wrong flag fails at compile time.
