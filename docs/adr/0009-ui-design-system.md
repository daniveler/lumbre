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

## Alternatives considered

- **Material UI / Chakra** — faster start, harder to restyle deeply.
- **Tailwind only** — accessibility of menus, dialogs and popovers would be ours to build.

## Consequences

- Updating shadcn components is a manual, reviewed change.
- A new style is a new token file plus a setting, without touching components.
