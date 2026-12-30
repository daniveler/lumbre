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

### Implementation notes (T-024)

- Auth emails use our own templates (`supabase/templates`, declared in `supabase/config.jsonc`). Their links go to
  `/auth/confirm?token_hash=…&type=…&next=…` instead of Supabase's verify endpoint: the token hash works on any
  device, while the default PKCE link only works in the browser that asked for it.
- `/auth/confirm` never spends the token on load. The user presses a button and a Server Action calls `verifyOtp`,
  because mail scanners open links and would otherwise burn the one-time token first.
- The current password is required to change it, except in sessions that come from an email link (`amr` method
  `recovery`, `invite`, `otp`…), where the user may not know it (`needsCurrentPassword`). Supabase enforces the
  same rule server-side (`secure_password_change`, `require_current_password`).
- Reset requests answer the same whether the account exists or not.
- Form state types and constants live in `form-state.ts`, apart from the Zod parsers, so Client Components do not
  pull Zod into the browser bundle.
- **Hosted projects cannot send these emails yet.** Since 2026-06-03, new free-tier Supabase projects on the
  default email provider cannot customise templates (changelog 46599); a custom SMTP provider lifts that, and the
  default provider only delivers to members of the Supabase organisation anyway. Until T-103 (custom domain +
  Resend), the hosted configs declare no templates, and `AUTH_EMAIL_LINKS_ENABLED` (unset on Vercel, `true` locally
  and in CI) hides the reset link, returns 404 on `/forgot-password` and makes the reset action refuse. Changing
  the password while signed in needs no email and works everywhere.
- To enable them with T-103: add the SMTP settings and the `template` block to `supabase/remote/*`. The CLI only
  reads `content_path` inside `--workdir`, so the deploy workflow must copy `supabase/templates` next to the remote
  config first (and `.gitignore` the copies). Then set `AUTH_EMAIL_LINKS_ENABLED=true` in Vercel.

### Implementation notes (T-023)

- "Continue with Google" is a form posting to the `signInWithGoogle` Server Action, which asks Supabase for the
  consent URL (`signInWithOAuth`, PKCE: the verifier stays in a cookie of the browser that started) and
  redirects there. `prompt=select_account` lets people with several Google accounts pick the invited one.
- Google returns through Supabase to `/auth/callback?code=…&next=…`. The Route Handler exchanges the code for a
  session, runs the same post-sign-in step as the password form (`afterSignIn`: profile language → cookie) and
  goes to `next`, validated again with `safeNextPath`.
- **Invite-only still holds:** with `enable_signup = false`, Supabase only lets a Google account in when its
  verified email matches an existing user (automatic identity linking). Otherwise it returns
  `error_code=signup_disabled`, shown as "invite-only" on the sign-in page; cancelling at Google and any other
  failure have their own messages (`toOAuthError`, unit tested).
- One OAuth client per trust level: "Lumbre demo" (local stack + demo project) and "Lumbre" (production only),
  so a leaked demo secret cannot be used against production. Credentials are never committed: the configs
  reference `env(…)` (checked by `auth-config.test.ts`); locally from `supabase/.env`, on deploy from the GitHub
  Environment secrets `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET` (the workflow fails early without
  them).
- Publishing the consent screen needs a public home page and privacy policy on a domain we own: the sign-in
  page (what Lumbre is + links to the legal pages), `/privacy` and `/terms` (public for everyone, es/en; facts
  in `core/legal/legal.ts`; update the policy whenever Lumbre keeps new kinds of data). Ownership of
  `lumbre-coral.vercel.app` is proven to Search Console with the `google-site-verification` meta tag.
- E2E never reaches Google: it checks what Supabase is asked and where it would redirect, and replays the
  callback's error answers. The full round trip is checked by hand on each environment.

## Alternatives considered

- **Step-up MFA only when entering finance modules** — finance previews on the home would leak data or need blurring.
- **Open sign-up** — unnecessary exposure for a personal tool.

## Consequences

- Until finance modules exist, MFA is designed (contract flag) but not enforced; it ships before the Expenses module
  (backlog T-102).
- Inviting people other than the owner requires a custom domain and SMTP (backlog T-103).
