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

## Alternatives considered

- **Step-up MFA only when entering finance modules** — finance previews on the home would leak data or need blurring.
- **Open sign-up** — unnecessary exposure for a personal tool.

## Consequences

- Until finance modules exist, MFA is designed (contract flag) but not enforced; it ships before the Expenses module
  (backlog T-102).
- Inviting people other than the owner requires a custom domain and SMTP (backlog T-103).
