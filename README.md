# Lumbre

> 🇪🇸 [Versión en español más abajo](#español)

Lumbre is a personal command center: one dashboard that hosts small, self-built apps for everyday tasks. The first
app is **Reading** (a reading log with statistics and recommendations); **Expenses** and **Investments** come next.

**Status:** work in progress — building the first preliminary version. See [`docs/TASKS.md`](docs/TASKS.md).

## Stack

Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS v4 · shadcn/ui · Supabase (Postgres, Auth, Storage) ·
Drizzle ORM · next-intl · Vitest · Playwright · GitHub Actions · Vercel

## Architecture

A modular monolith: each app is an isolated module with its own database schema, logic, UI and translations, and
lint rules forbid imports between modules. Decisions are recorded as ADRs in [`docs/adr`](docs/adr).

## Getting started

Requirements: Node.js ≥ 24.15, pnpm, Docker Desktop (for the local Supabase stack).

```bash
pnpm install
cp .env.example .env.local   # fill in the values
pnpm db:start                # local Supabase
pnpm dev                     # http://localhost:3000
```

| Command                                              | Purpose                                          |
| ---------------------------------------------------- | ------------------------------------------------ |
| `pnpm typecheck` · `pnpm lint` · `pnpm format:check` | Static checks                                    |
| `pnpm test` · `pnpm test:e2e`                        | Unit and end-to-end tests                        |
| `pnpm db:generate`                                   | Generate SQL migrations from the Drizzle schemas |

---

## Español

Lumbre es un centro de mando personal: un único dashboard que reúne pequeñas apps propias para el día a día. La
primera es **Lecturas** (registro de lecturas con estadísticas y recomendaciones); después llegarán **Gastos** e
**Inversiones**.

**Estado:** en desarrollo, construyendo la primera versión preliminar. Consulta [`docs/TASKS.md`](docs/TASKS.md).

La arquitectura es un monolito modular: cada app es un módulo aislado con su propio esquema de base de datos,
lógica, interfaz y traducciones. Las decisiones están documentadas como ADRs en [`docs/adr`](docs/adr).
