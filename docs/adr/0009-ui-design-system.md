# 0009. UI: Tailwind CSS, shadcn/ui and swappable design tokens

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The look is a dense, dark-first "command center", with light and dark modes following the system by default, and the
style must be easy to change later. Desktop first, responsive for quick checks on mobile. No PWA.

## Decision

- **Tailwind CSS v4** and **shadcn/ui** (Radix base): component source is copied into `src/components/ui` and owned
  by the project.
- **Design tokens as CSS variables** in `src/styles/themes/<style>.css`, selected with `data-style` on `<html>`;
  each style defines light and dark values. Components only use tokens, never raw colors.
- First style **"amber"** (graphite + amber). Dark: background `#0F1115`, surface `#181B21`, border `#2A2E36`,
  text `#E6E8EB`, accent `#F5A524`. In light mode the amber is darkened until it meets WCAG AA contrast.
- Green and red are reserved for meaning (gain/loss, success/error), never as the accent.
- `next-themes` for light/dark with the system as default. Collapsible sidebar; drawer on mobile.

### Implementation notes (T-028)

- `src/styles/themes/amber.css` defines `:root[data-style="amber"]` (light) and `:root[data-style="amber"].dark`
  with hex values; `globals.css` maps them to Tailwind colors (plus a semantic `success` color).
- Light mode uses a darker amber (`#a35207`) for `primary` so that both white-on-amber and amber-on-background
  reach 4.5:1; the brighter `#c06a0c` is used for the focus ring and charts (3:1 non-text).
- `amber.test.ts` computes the WCAG contrast of every text/surface pair (4.5:1) and of focus rings (3:1) in both
  modes, and checks both modes define the same tokens. A new style must pass the same test.

### Implementation notes (T-029)

- Signed-in pages live in the `(shell)` route group: shadcn `Sidebar` (collapses to icons on desktop, `Sheet`
  drawer below `md`) and a top bar with the sidebar toggle and the language, theme and account menus
  (`src/core/ui/shell`). Pages reached without a session use the `(auth)` layout, a centred card.
- The expanded/collapsed state is kept in the `lumbre-sidebar` cookie, read by the shell layout so the first paint
  has the right width; Ctrl/Cmd+B toggles it.
- shadcn components are owned code and were adapted: no hard-coded text (the sidebar takes translated `labels`,
  the sheet a `closeLabel`), `aria-expanded` on the trigger, a visible close button in the mobile drawer, the rail
  hidden from assistive technology (the trigger covers it), and `useIsMobile` on `useSyncExternalStore`. Hooks go
  to `src/lib` (`components.json`), which the architecture boundaries know about.
- The theme menu shows the sun or moon icon with CSS (`dark:`), so server and client markup match.
- Next.js keeps recently visited pages in the DOM (hidden) for back/forward navigation, so two forms can coexist.
  `FormField` ids come from `useId`, never from the field name, and E2E tests select fields that are visible.

### Implementation notes (T-031)

- The theme is saved in the profile (`core.profiles.theme`) from the top bar and from Settings, while next-themes
  applies it in the browser at once. `ProfileSync` (in the shell, behind `<Suspense>`) renders `ThemeSync`, which
  applies the saved theme when it differs from this browser's: a choice made on another device shows up on the
  next page load. It acts only when the saved value changes, and never after the user picked a theme on that
  page (`chooseTheme`): the profile value streams in late and must not undo a choice that is being saved.
- The theme radio group shows the saved value until hydration (`useIsClient`), then next-themes' value, so the
  server and client markup match.
- Constants used by both the schema and Client Components (themes, preview interval limits) live in
  `core/db/constants.ts`, so Drizzle stays out of the browser bundle.

## Alternatives considered

- **Material UI / Chakra** — faster start, harder to restyle deeply.
- **Tailwind only** — accessibility of menus, dialogs and popovers would be ours to build.

## Consequences

- Updating shadcn components is a manual, reviewed change.
- A new style is a new token file plus a setting, without touching components.
