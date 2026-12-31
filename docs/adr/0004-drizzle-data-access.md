# 0004. Drizzle ORM, one Postgres schema per module, server-only data access

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Modules must not touch each other's tables (ADR 0001). The app may become multi-user. Supabase exposes a public
Data API that we do not need, because all data access happens on our server.

## Decision

- **Drizzle ORM** defines tables in TypeScript (`src/core/db/schema.ts`, `src/modules/<name>/db/schema.ts`) using
  one **Postgres schema per module** (`core`, `reading`, …).
- `drizzle-kit generate` writes SQL migrations to `supabase/migrations` (Supabase timestamp prefix); the Supabase CLI
  applies them (`supabase db reset` locally, `supabase db push` on hosted projects).
- The database is accessed **only from the server** through Drizzle. Every repository function receives the `userId`
  from the session, never from client input. Every user-owned row carries `user_id`.
- **RLS is enabled on every table with no policies** for `anon`/`authenticated`, so the Data API cannot read or write
  our data (defence in depth). The server connection bypasses RLS by design.

## Alternatives considered

- **supabase-js for all queries with RLS policies** — authorization in SQL policies; harder to test and type, and
  mixes concerns with our module boundaries.
- **Prisma** — heavier client and weaker support for multiple Postgres schemas in one project.

## Consequences

- Typed queries and schema changes reviewed as SQL in PRs.
- Authorization lives in our repositories; it must be covered by tests.
- Migrations are generated, never hand-edited, except for RLS/extension statements added on purpose.

## Notes

- **T-041 (2026-12-31): ownership is also enforced by foreign keys.** A child row (a reading, a quote) repeats
  `user_id` and references its parent by `(parent_id, user_id)`, against a unique `(id, user_id)` on the parent.
  The database then refuses a row attached to another user's parent, even if a repository forgot a filter. New
  modules follow the same pattern. `e2e/database.spec.ts` checks that every table in the app schemas has RLS on
  and no policies (add each new module's schema to its list), and that the `reading` constraints hold.
- **T-043 (2026-12-31): files go to Supabase Storage with the user's session.** Book covers live in the private
  bucket `reading-covers` (created by a migration), under `<user_id>/<book_id>/<random>.<ext>`. The server uploads
  and reads them with the signed-in user's Supabase client, not an admin key, so Storage's own policies (on
  `storage.objects`, for `authenticated`, each user's folder only) back up the app's checks; no new secret is
  needed. The browser never talks to Storage: covers are served by an app route that checks the owner, with
  `Cache-Control: private, immutable` (a changed cover gets a new name). These are the only RLS policies in the
  project, and they are outside the app schemas that `e2e/database.spec.ts` checks.
