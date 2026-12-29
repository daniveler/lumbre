# 0010. Environments and gated CI/CD

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

One developer, a public repository, real personal data in production and a public demo with fake data. Budget:
0 €/month (Vercel Hobby, Supabase Free, GitHub Actions).

## Decision

**Environments**

- **Local** — Supabase CLI stack in Docker, seeded with demo data.
- **Demo / pre-production** — Vercel project `lumbre-demo` + Supabase demo project. `DEMO_MODE` signs visitors in as
  a demo user, shows a banner and disables invitations and password changes. Pull request previews point here,
  never at production.
- **Production** — Vercel project `lumbre` + Supabase production project, `*.vercel.app` domain for now.

**Pipelines (GitHub Actions)**

- `ci.yml` on every pull request: typecheck, lint, unit tests, E2E against a local Supabase stack, production build.
  `main` is protected and requires it.
- `deploy.yml` on push to `main`: migrate and deploy the demo automatically → **manual approval** (GitHub
  Environment) → `pg_dump` backup → migrate production → `vercel deploy --prod`. Vercel's automatic production
  deploys are disabled so the schema and the code never get out of step.
- `demo-reset.yml` nightly: reseed the demo (also prevents free-tier pausing).
- Later: scheduled encrypted backups of production (T-100).

Secrets live only in GitHub Secrets and Vercel environment variables.

**Implementation notes (T-014)**

- `deploy.yml` calls the reusable `deploy-environment.yml` once per GitHub Environment (`demo`, then
  `production`). Each environment holds its own `VERCEL_PROJECT_ID` / `SUPABASE_PROJECT_REF` variables and its
  `SUPABASE_DB_URL` secret (session pooler URL: GitHub runners have no IPv6 for the direct connection).
- Migrations are applied with `supabase db push --remote=<db url>`; the app is built and deployed with the Vercel
  CLI (`vercel pull` → `vercel build` → `vercel deploy --prebuilt --prod`). `vercel.json` disables Vercel's Git
  deployments of `main`; the production Vercel project is not connected to Git at all.
- The pre-migration production backup (`supabase db dump`: roles, schema, data) is encrypted with GPG (AES-256,
  `BACKUP_PASSPHRASE`) before being uploaded as a 30-day artifact, because artifacts of a public repository are
  readable by anyone signed in to GitHub.
- Before migrating, each deploy applies the environment's Supabase Auth settings with
  `supabase config push --workdir supabase/remote/<environment>` (repository secret `SUPABASE_ACCESS_TOKEN`).
- `main` protection: pull request required, both CI checks required and up to date, conversations resolved,
  enforced for admins, no force pushes or deletion.

## Alternatives considered

- **Informational CI only** — faster merges, but broken code can reach production.
- **Manual deploys** — error-prone and not representative of professional practice.

## Consequences

- Work happens in branches and small pull requests even as a solo developer.
- Each push waits a few minutes for checks; flaky tests block deploys and must be fixed, not skipped.
