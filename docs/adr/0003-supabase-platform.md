# 0003. Supabase as data, auth and storage platform

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The project needs a relational database, authentication (email/password, Google, password recovery, TOTP),
invitations and file storage (book covers, bank Excel exports), at a budget of 0 €/month to start. Third-party
hosting is acceptable as long as data can be moved elsewhere.

## Decision

Use **Supabase**: Postgres, Supabase Auth and Supabase Storage.

- Two hosted projects (the free-tier limit): **production** and **demo/pre-production**. Development and CI use the
  local stack from the Supabase CLI (Docker).
- Public sign-up disabled; users join by invitation (ADR 0007).
- In production, Auth emails go through our own SMTP provider (e.g. Resend) once a custom domain exists; the built-in
  SMTP only reaches project members and is heavily rate limited.

## Alternatives considered

- **Database only (Neon) + auth library in the app (Better Auth / Auth.js)** — more control, more work; invitations,
  TOTP and account linking would be ours to build and secure.
- **Firebase** — not relational; a poor fit for structured financial and reading data.

## Consequences

- Auth, TOTP (AAL2), invitations and storage are available without custom security code.
- Free tier: no daily backups and projects pause after a week of inactivity. Mitigations: a scheduled encrypted
  `pg_dump` of production (backlog T-100) and a nightly demo reset that also keeps the demo active.
- Portability: standard Postgres (`pg_dump`) and S3-compatible storage, so data can move to another provider.
