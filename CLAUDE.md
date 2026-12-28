@AGENTS.md

# Lumbre — working notes for AI sessions

Lumbre is a personal dashboard ("centro de mando") that hosts small self-built apps (modules). First module:
**Reading** (Lecturas). Planned: Expenses (Gastos) and Investments (Inversiones). It is a daily-use tool and a public
portfolio project, so code quality, tests and docs matter.

## Start of every session

1. Read `docs/TASKS.md` — the task log. Pick up the next open task of the current phase.
2. Read the ADRs in `docs/adr/` relevant to what you touch, and the spec in `docs/specs/` for the feature.
3. Talk to the owner (Daniel) in **Spanish**. Code, identifiers, commits, ADRs and specs are in **English**.

## Commands

| Command                                  | What it does                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                               | Next.js dev server                                                      |
| `pnpm typecheck`                         | `next typegen` + `tsc --noEmit`                                         |
| `pnpm lint`                              | ESLint, incl. architecture boundaries                                   |
| `pnpm format` / `pnpm format:check`      | Prettier                                                                |
| `pnpm test` / `pnpm test:watch`          | Vitest unit tests (`*.test.ts(x)` next to the code)                     |
| `pnpm test:e2e`                          | Playwright E2E (`e2e/`), starts the app on port 3100                    |
| `pnpm db:start` / `db:stop` / `db:reset` | Local Supabase stack (needs Docker Desktop running)                     |
| `pnpm db:generate`                       | Generate SQL migrations from Drizzle schemas into `supabase/migrations` |

On Windows PowerShell, call pnpm as `& "$env:APPDATA\npm\pnpm.cmd" <script>` if plain `pnpm` prints nothing.

## Architecture (see `docs/adr/`)

- **Modular monolith.** `src/app` holds thin route files only. Shared code lives in `src/core`; each app lives in
  `src/modules/<name>/` (`module.ts`, `db/`, `domain/`, `data/`, `integrations/`, `actions/`, `ui/`, `preview/`,
  `i18n/`). `src/registry` wires modules into the app. UI primitives: `src/components/ui` (shadcn/ui), helpers:
  `src/lib`.
- **Boundaries are enforced by ESLint** (`eslint-plugin-boundaries`): a module may import `core`, `components`,
  `lib` and itself — never another module. `core` never imports modules or the registry. Do not disable the rule.
- **Ports only where there is real variability**: `RecommendationEngine`, `BookProvider`, `Cipher`. Everything else
  follows the simple path domain → data → actions → ui.
- **Data access is server-only** (Drizzle). Repositories always take `userId` from the session, never from client
  input. Validate inputs with Zod. Each module has its own Postgres schema; RLS is enabled with no anon policies.
- **Sensitive fields are encrypted in the app** (`core/crypto`) before they reach the database.
- **Every user-visible string goes through next-intl** (es default, en). No hard-coded UI text in components.
- **Theme via CSS variable tokens** (`src/styles/themes/`); never hard-code colors. Green/red are semantic only.

## Next.js 16 specifics

- This Next.js differs from older training data: read `node_modules/next/dist/docs/` before using an API.
- `middleware.ts` is now **`proxy.ts`**. Cache Components and Partial Prefetching are enabled in `next.config.ts`.

## Workflow

- Hybrid method (ADR 0011): light spec per feature → vertical slice in a small PR → tests first for critical
  logic (domain rules, crypto, auth guards, importers) → CI + `/code-review` + Daniel's review before merge.
- Branch per task: `feat/T-040-book-search`. Conventional commits with the task ID:
  `feat(reading): add book search (T-040)`.
- **Update `docs/TASKS.md` in the same change that completes a task** (mark `[x]`, date, PR, move to History).
- New architectural decision → new ADR (`docs/adr/NNNN-title.md`, template in `docs/adr/0000-template.md`).

## Never

- Commit anything under `private/` (it holds the owner's Notion export with personal notes) or any `.env*` file
  other than `.env.example`.
- Point preview deployments or tests at the production database.
