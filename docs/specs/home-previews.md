# Spec: home previews (phase 3)

Status: agreed with Daniel on 2026-12-30 from the design canvas (layout **B**, mobile **2**). Tasks T-035 to
T-038.

## Goal

The home page shows the user's enabled apps at a glance: one **featured** app large, the others smaller, each
with a carousel of slides the app renders on the server.

## Layout

- **Desktop (≥ `lg`)**: a three-column grid. The featured card spans two columns and two rows; the other apps
  fill the remaining cells (two beside it, then rows of three). With no other apps, the featured card takes the
  whole width.
- **Phone and tablet (< `lg`)**: the featured card on top, full width; under it an "Otras apps" heading and a row
  of compact cards that scrolls sideways (scroll snap, the next card peeking in).
- Each card has a header (app icon, name, "Abrir" link to the app), the slide area and the carousel controls.
- The slide area is a CSS container (`@container`), so a module styles its slides with container queries
  (`@md:` …) and they adapt to the featured and compact cards without knowing which one they are in.

## Which app is featured (T-038)

- Settings → Inicio gets **"Destacar la última app que has abierto"** (switch, **on** by default) and **"App
  destacada"** (a select of the enabled apps, disabled while the switch is on).
- Switch on: the featured app is the last app the user opened (any of its pages), saved in the profile so it is
  the same on every device. If they have not opened any yet, or that app is now disabled, the selected app is
  used.
- Switch off, or no last app: the selected app. If none is selected or it is disabled, the first enabled app
  in the user's order (Settings → Apps).
- Built in T-038:
  - `pickFeaturedId` (`core/home/featured.ts`) holds the rule above; `splitFeatured` falls back to the user's
    order.
  - The profile has `feature_last_opened` (default `true`), `featured_module_id` and `last_opened_module_id`.
  - `requireEnabledModule`, the guard every module page already calls, records the app with `after()`: after
    the response and only when it changed, so opening an app is never slower. A failure is only logged.
  - The select shows the first enabled app while nothing is chosen, which is the app the home falls back to.
    Each change is saved at once (no "Guardar") and undone with a message if saving fails.
  - The save action lives in the registry, which knows the installed modules the choice is checked against.

## Slides and carousel (T-036)

- Slides come from `ModuleDefinition.preview.getSlides({ userId, locale })`, called on the server for each card,
  each card behind its own `<Suspense>` with a skeleton, so a slow app does not hold the others back.
- Rotation every `previewIntervalS` seconds from the profile (3–60, default 8). It pauses while the pointer is
  over the card or focus is inside it. Dots move to a slide and say which one is shown (`aria-current`);
  the slide label is announced politely when the user changes it, not on automatic rotation.
- **Each change slides sideways** (the new slide comes in from the side of the direction it moves to). With
  `prefers-reduced-motion: reduce` there is no automatic rotation and no slide animation: changes are instant.
- A pause/resume button next to the dots stops the rotation for good (WCAG 2.2.2: content that moves by itself
  needs a way to stop it; hover and focus only pause it for a while). Hidden with reduced motion, where nothing
  rotates.
- One slide: no dots, no rotation.

## States (T-035, T-037)

- An app without a `preview`, or whose `getSlides` returns nothing: the card says there is nothing to show yet,
  with the link to open the app.
- `getSlides` fails: that card says the preview could not be loaded (logged on the server); the others still
  render.
- No apps enabled: the home explains it and links to Settings → Apps.

## Out of scope

Real Reading slides (phase 4, "preview" slice); preview data caching; reordering apps from the home.
