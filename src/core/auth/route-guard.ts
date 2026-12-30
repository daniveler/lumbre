/**
 * Pure routing rules for authentication, used by `src/proxy.ts`. Kept free of Next.js and Supabase so they
 * can be unit tested. The proxy is a first, optimistic check; pages and Server Actions still verify the
 * session close to the data (see `current-user.ts`).
 */

export const LOGIN_PATH = "/login";
export const HOME_PATH = "/";

export const PRIVACY_PATH = "/privacy";
export const TERMS_PATH = "/terms";

/** Pages reachable without a session. `/auth/*` holds the OAuth callback and email-link confirmation. */
const PUBLIC_EXACT = new Set([LOGIN_PATH, "/forgot-password", PRIVACY_PATH, TERMS_PATH]);
const PUBLIC_PREFIXES = ["/auth/"];

/**
 * Public pages a signed-in user still needs: `/auth/*` finishes a sign-in or an email-link flow, and the legal
 * pages are for everyone.
 */
const PUBLIC_FOR_SIGNED_IN_EXACT = new Set([PRIVACY_PATH, TERMS_PATH]);
const PUBLIC_FOR_SIGNED_IN_PREFIXES = ["/auth/"];

export function isPublicPath(pathname: string): boolean {
  return (
    PUBLIC_EXACT.has(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}

/**
 * Returns `value` if it is a same-origin path that is safe to redirect to after signing in; otherwise
 * the home page. Prevents open redirects (`//evil.example`, `/\evil.example`, absolute URLs).
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return HOME_PATH;
  }
  const pathname = value.split(/[?#]/, 1)[0] ?? "";
  if (isPublicPath(pathname)) {
    return HOME_PATH;
  }
  return value;
}

export type RouteDecision = { action: "next" } | { action: "redirect"; to: string };

export function decideRoute(input: {
  pathname: string;
  search: string;
  isAuthenticated: boolean;
}): RouteDecision {
  const { pathname, search, isAuthenticated } = input;

  if (isPublicPath(pathname)) {
    const signedInMayStay =
      PUBLIC_FOR_SIGNED_IN_EXACT.has(pathname) ||
      PUBLIC_FOR_SIGNED_IN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
    if (isAuthenticated && !signedInMayStay) {
      const next = new URLSearchParams(search).get("next");
      return { action: "redirect", to: safeNextPath(next) };
    }
    return { action: "next" };
  }

  if (isAuthenticated) {
    return { action: "next" };
  }

  const target = `${pathname}${search}`;
  if (target === HOME_PATH) {
    return { action: "redirect", to: LOGIN_PATH };
  }
  return { action: "redirect", to: `${LOGIN_PATH}?${new URLSearchParams({ next: target })}` };
}
