# 0007. Invitation-only authentication with conditional MFA

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The app is for the owner first, with the option of inviting other people later. Finance modules hold sensitive data
and need a second factor; previews of those modules on the home page would otherwise expose figures.

## Decision

- **Supabase Auth** with **email + password** and **Google** sign-in; password recovery and change are required.
- **Invitation only**: public sign-up disabled; the admin (owner) invites by email from Settings
  (`auth.admin.inviteUserByEmail`), tracked in `core.invitations`. Roles: `admin`, `user`.
- Google and email/password accounts with the same verified email resolve to the same user.
- **Conditional MFA at login**: if the user has any enabled module with `requiresMfa`, the session must reach AAL2
  (TOTP) before any page renders; enabling such a module requires enrolling TOTP first. With MFA done, previews show
  full data.
- Session handling in `proxy.ts` (`@supabase/ssr`): refresh the session and redirect to `/login` when missing.

### Implementation notes (T-032)

- Auth settings are code: `supabase/config.jsonc` (local) and `supabase/remote/{demo,production}/supabase/config.jsonc`
  (hosted, pushed by the deploy workflow with `supabase config push`; only declared keys are pushed).
- Shared policy, enforced by `src/core/auth/auth-config.test.ts`: sign-up and anonymous sign-ins disabled,
  passwords of at least 12 characters (length over composition rules), email confirmation, secure password change
  requiring the current password. Each hosted project only redirects to its own deployment (demo also to its
  Vercel preview URLs).
- Bootstrapping: the first account of an environment is invited from the Supabase dashboard and becomes admin
  through the `core.profiles` trigger; this is only safe because public sign-up is disabled.

### Implementation notes (T-022)

- Email/password sign-in is a Server Action (`src/core/auth/actions.ts`) used through `useActionState`. Inputs are
  validated with Zod on the server; the form uses `noValidate` so every message comes from our catalogs.
- Supabase errors are mapped to translatable codes (`toLoginFormError`); raw messages never reach the UI. A wrong
  password and an unknown email give the same error, so the form does not reveal which accounts exist.
- After sign-in the user goes to `next` only if `safeNextPath` accepts it (same-origin, not a public page).
- Sign-out uses the `local` scope: it ends the session on this device only.
- The Supabase server client calls `await io()` after reading cookies: the Auth client reads the clock when it is
  created, which Cache Components only allows at request time.
- E2E tests create and delete their own confirmed users with the local stack's admin key, read from
  `supabase status` (never committed), and refuse to run against any non-local Supabase URL.

## Alternatives considered

- **Step-up MFA only when entering finance modules** — finance previews on the home would leak data or need blurring.
- **Open sign-up** — unnecessary exposure for a personal tool.

## Consequences

- Until finance modules exist, MFA is designed (contract flag) but not enforced; it ships before the Expenses module
  (backlog T-102).
- Inviting people other than the owner requires a custom domain and SMTP (backlog T-103).
