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

## Alternatives considered

- **Informational CI only** — faster merges, but broken code can reach production.
- **Manual deploys** — error-prone and not representative of professional practice.

## Consequences

- Work happens in branches and small pull requests even as a solo developer.
- Each push waits a few minutes for checks; flaky tests block deploys and must be fixed, not skipped.
