# Lumbre — Task log

Single source of truth for planned work and its history.

**Conventions**

- Each task has a stable ID (`T-NNN`). IDs are never reused or renumbered.
- Open task: `- [ ] T-012 · description`
- Done task: `- [x] T-012 · description · YYYY-MM-DD · #PR` — then move it to **History** (newest first).
- New tasks are appended to their phase with the next free ID. Dropped tasks are marked
  `- [~] T-012 · description · dropped: <reason>` and moved to History. Nothing is deleted.
- Commits and PRs reference the task ID (e.g. `feat(reading): add book search (T-040)`).
- The task list is updated in the same PR that completes the task.

---

## Phase 0 — Planning

_All planning tasks are done — see History._

## Phase 1 — Walking skeleton (days 1–2)

_All phase 1 tasks are done — see History._

## Phase 2 — Core (days 2–4)

_All phase 2 tasks are done — see History (T-025 moved to the backlog)._

## Phase 3 — Home (days 4–5)

Spec: `docs/specs/home-previews.md` (layout B with a featured app; mobile: featured + sideways row).

All phase 3 tasks are done (see History).

## Phase 4 — Reading app (days 5–9)

- [ ] T-049 · Statistics: books/pages per year/month, top genres/authors, days per book (tests first)
- [ ] T-050 · `RecommendationEngine` port + rule-based engine: rank backlog, suggest new books (tests first)
- [ ] T-051 · Recommendations screen
- [ ] T-053 · Reading `dataPort.import` (used by the Notion import)

## Phase 5 — v0 wrap-up (days 9–10)

- [ ] T-060 · Notion import script with `--dry-run` report
- [ ] T-061 · Demo seed data + `DEMO_MODE` (demo user, banner, restricted actions)
- [ ] T-062 · `demo-reset.yml` nightly job
- [ ] T-063 · E2E for main flows (login, add book, book page, home previews, language/theme)
- [ ] T-064 · README (English + Spanish) with architecture diagrams
- [ ] T-065 · Preliminary version published in demo / pre-production
- [ ] T-066 · (if time allows) Production go-live + real Notion import

## Backlog — after v0

- [ ] T-100 · Scheduled encrypted backups of production (destination to decide, e.g. Cloudflare R2)
- [ ] T-101 · Data export/import UI per module
- [ ] T-102 · TOTP MFA + conditional MFA rule at login (before finance apps)
- [ ] T-103 · Custom domain + Resend SMTP (needed to invite other people). Then push the email templates to the
      hosted projects and set `AUTH_EMAIL_LINKS_ENABLED=true` there (see ADR 0007, T-024 notes)
- [ ] T-025 · Invitations (admin only): invite by email, public sign-up disabled. Moved here from phase 2 on
      2026-12-29: it needs T-103 to email anyone but the owner, and in v0 the owner is the only user
- [ ] T-104 · Expenses app (Gastos)
- [ ] T-105 · Investments app (Inversiones)
- [ ] T-106 · Scheduled jobs system for modules

---

## History

- [x] T-048 · Series detection from title + confirm/correct UI (tests first, real Notion titles) · 2027-01-02 · #34
- [x] T-054 · Per-app settings: `settingsPath` in the module contract, gear in the app header, link from
      Settings → Apps; Reading settings page with the abandoned threshold (1–24 months) · 2027-01-02 · #33
- [x] T-047 · "Abandonar" and "Sigo leyéndolo" actions on the book page (the derived "abandoned" status and its
      threshold were built in T-044); "Terminar" keeps the review of the open reading · 2027-01-02 · #32
- [x] T-052 · Reading preview slides: currently reading, last finished + rating, next in list (moved up on 2026-12-31 so
      the home shows real books early) · 2026-12-31 · #31
- [x] T-046 · Readings and re-reads: start, finish, read again, add an earlier reading, edit and delete readings,
      stars and review (encrypted); change or remove the cover from "Editar datos" · 2026-12-31 · #30
- [x] T-045 · Book page (F2): header with status and rating, section links, synopsis hidden by default, readings
      timeline, Markdown notes and quotes (encrypted), "Editar datos", delete the book · 2026-12-31 · #29
- [x] T-044 · Library (B2): "Leyendo ahora", list/grid toggle, status facets, filters (search, acquisition,
      genre, author, year read) and sort in the URL, derived status (tests first), "Añadir libro" as a dialog
      over the library · 2026-12-31 · #28
- [x] T-043 · Add book (A2): search by title/author/ISBN, manual entry, first reading, duplicates, cover copied
      to Storage · 2026-12-31 · #27
- [x] T-042 · `BookProvider` port: Google Books + Open Library fallback + fake provider, ISBN parsing, search
      cache (tests first) · 2026-12-31 · #26
- [x] T-041 · `reading` schema: books (per user), readings, quotes, search_cache, settings; ownership enforced
      by composite foreign keys; database invariants tested in E2E · 2026-12-31 · #25
- [x] T-040 · Spec `docs/specs/reading.md` (decisions 1–7; mockups next) · 2026-12-31 · #24
- [x] T-038 · Featured app setting: "Destacar la última app que has abierto" (on by default) + "App
      destacada" select; last opened app saved in the profile · 2026-12-31 · #23
- [x] T-036 · `PreviewCarousel`: interval from the profile, pause on hover/focus and with a button, dots,
      sideways slide animation, reduced motion · 2026-12-31 · #22
- [x] T-037 · Empty state when no apps are enabled (link to Settings → Apps) · 2026-12-30 · #20
- [x] T-035 · Home grid: featured app large + the others (desktop bento grid, sideways row on phones),
      server-side `getSlides` per card behind its own Suspense, "nothing to show" and error states per card ·
      2026-12-30 · #20
- [x] T-023 · Login with Google: "Continuar con Google" on the sign-in page, `/auth/callback`, invite-only
      (only existing accounts, matched by verified email), one OAuth client for local + demo and one for
      production, credentials only in env/secrets; public `/privacy` policy and Search Console tag for
      publishing the consent screen · 2026-12-30 · #17
- [x] T-031 · Settings: theme and language saved in the profile (follow the user across devices), preview
      interval (3–60 s), enable/disable and order apps; "Ajustes" in the sidebar and account menu · 2026-12-30 ·
      #15
- [x] T-030 · Module contract (`ModuleDefinition`) + registry: enabled modules and order from `core.user_modules`,
      "Apps" group in the sidebar, page guard, translated 404 pages, `reading` module skeleton · 2026-12-30 ·
      #14
- [x] T-029 · Shell: sidebar that collapses to icons (remembered in a cookie, Ctrl/Cmd+B), mobile drawer, top bar
      with language, theme and account menus; auth pages share a centred layout · 2026-12-29 · #12
- [x] T-024 · Forgot / reset password (email link confirmed with a button, any device) and change password with
      the current one. The reset email is local-only until T-103 · 2026-12-29 · #11
- [x] T-022 · Login with email/password: Server Action, translated errors, safe `next` redirect, sign-out,
      E2E with throwaway local users · 2026-12-29 · #10
- [x] T-032 · Supabase Auth configuration as code (sign-up disabled, password policy, redirect URLs), pushed by
      the deploy workflow · 2026-12-29 · #9
- [x] T-028 · Theme tokens `amber` (light + dark, AA contrast checked by tests) + next-themes (system default) ·
      2026-12-29 · #7
- [x] T-027 · i18n with next-intl (es default, en), module message merging, `Intl` formatting (cookie →
      Accept-Language → es; typed keys; root layout `instant = false`, see ADR 0008) · 2026-12-29 · #6
- [x] T-015 · Walking skeleton deployed to demo (https://lumbre-demo-sandy.vercel.app) and, after approval, to
      production (https://lumbre-coral.vercel.app) · 2026-12-29 · #8
- [x] T-014 · `deploy.yml`: migrate + deploy demo; gated production job (approval → encrypted backup → migrate →
      deploy) · 2026-12-29 · #4, #8
- [x] T-013 · Supabase projects (demo + production, West EU) and Vercel projects (`lumbre-demo`, `lumbre`);
      GitHub environments, secrets and Vercel env vars checked with a validation script · 2026-12-29 · —
- [x] T-021 · Supabase SSR auth client + `proxy.ts` (session refresh, redirect to `/login` with a safe `next`),
      `getCurrentUser()` DAL guard · 2026-12-29 · #5
- [x] T-020 · `core` schema: profiles, user_modules, invitations (+ RLS enabled, no anon policies; profile
      trigger on `auth.users`, first user becomes admin) · 2026-12-29 · #3
- [x] T-011 · GitHub repository (public) + branch protection on `main` (PR required, both CI checks required and
      up to date, conversations resolved, applies to admins, no force push or deletion) · 2026-12-29 · #2
- [x] T-012 · `ci.yml`: typecheck, lint, unit, E2E (local Supabase), build — first green run on GitHub ·
      2026-12-29 · #1
- [x] T-026 · `core/crypto`: `Cipher` port + `AesGcmCipher` with key versioning (tests first) · 2026-12-28 · #2
- [x] T-008 · Supabase CLI local stack (Docker) + Drizzle ORM + drizzle-kit migrations into `supabase/migrations`
      · 2026-12-28 · #1
- [x] T-010 · ADRs 0001–0011 recording the planning decisions · 2026-12-28 · initial commit
- [x] T-009 · `CLAUDE.md` with project conventions (links to this file, ADRs and specs) · 2026-12-28 · initial commit
- [x] T-007 · Playwright setup with a smoke E2E test · 2026-12-28 · initial commit
- [x] T-006 · Vitest setup with a first passing test · 2026-12-28 · initial commit
- [x] T-005 · ESLint (incl. `eslint-plugin-boundaries` module rules) + Prettier · 2026-12-28 · initial commit
- [x] T-004 · Tailwind CSS v4 + shadcn/ui setup · 2026-12-28 · initial commit
- [x] T-003 · Scaffold Next.js 16 (App Router) + TypeScript strict + pnpm · 2026-12-28 · initial commit
- [x] T-002 · Initialise git repo, `.gitignore` (incl. `private/`), move Notion export to `private/` · 2026-12-28 ·
      initial commit
- [x] T-001 · Discovery (questions 1–45), architecture decisions and v0 plan approved · 2026-12-28 · —
