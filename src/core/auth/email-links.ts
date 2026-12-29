/**
 * Whether this environment can send our auth emails (password reset now, invitations later).
 *
 * Our templates link to `/auth/confirm`, but Supabase only applies custom templates on free-tier projects
 * that use a custom SMTP provider. Until the hosted projects get one (T-103: custom domain + Resend), the
 * flows that depend on an email stay off there. Local Supabase and CI set `AUTH_EMAIL_LINKS_ENABLED=true`.
 */
export function authEmailLinksEnabled(): boolean {
  return process.env.AUTH_EMAIL_LINKS_ENABLED === "true";
}
