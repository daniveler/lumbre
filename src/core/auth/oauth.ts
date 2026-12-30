import { safeNextPath } from "./route-guard";

/** Path Supabase sends the browser back to after Google (`src/app/(auth)/auth/callback/route.ts`). */
export const OAUTH_CALLBACK_PATH = "/auth/callback";

export const OAUTH_ERRORS = ["signupDisabled", "cancelled", "oauthFailed"] as const;
export type OAuthError = (typeof OAUTH_ERRORS)[number];

export function isOAuthError(value: unknown): value is OAuthError {
  return typeof value === "string" && (OAUTH_ERRORS as readonly string[]).includes(value);
}

/** Where Google (through Supabase) returns, carrying the page the user wanted, validated again on arrival. */
export function oauthCallbackUrl(origin: string, next: string | null | undefined): string {
  const url = new URL(OAUTH_CALLBACK_PATH, origin);
  const safeNext = safeNextPath(next);
  if (safeNext !== "/") {
    url.searchParams.set("next", safeNext);
  }
  return url.toString();
}

/**
 * Turns the error Supabase appends to the callback URL into a code the sign-in page can translate. Supabase
 * answers `signup_disabled` when a Google account matches no existing user (Lumbre is invite-only), and Google
 * answers `access_denied` when the user cancels.
 */
export function toOAuthError(params: URLSearchParams): OAuthError {
  const code = params.get("error_code");
  const description = params.get("error_description") ?? "";
  if (code === "signup_disabled" || /signups? not allowed/i.test(description)) {
    return "signupDisabled";
  }
  if (params.get("error") === "access_denied") {
    return "cancelled";
  }
  return "oauthFailed";
}

/** The sign-in page URL that shows `error`, keeping the page the user wanted. */
export function loginUrlWithError(error: OAuthError, next: string | null | undefined): string {
  const params = new URLSearchParams({ error });
  const safeNext = safeNextPath(next);
  if (safeNext !== "/") {
    params.set("next", safeNext);
  }
  return `/login?${params.toString()}`;
}
