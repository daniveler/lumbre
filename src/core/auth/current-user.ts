import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { LOGIN_PATH } from "./route-guard";
import { createSupabaseServerClient } from "./supabase-server";

export type CurrentUser = {
  id: string;
  email: string | null;
  /** How this session was obtained (`amr` claim): `password`, `recovery`, `invite`, `oauth`… */
  authMethods: string[];
};

/**
 * The signed-in user, or `null` without a session. Verifies the JWT (getClaims) instead of trusting the proxy.
 * For code that also runs on public pages (e.g. picking the request's language); pages, Server Actions and
 * repositories use `getCurrentUser`. Reads cookies, so callers must render behind a <Suspense> boundary
 * (Cache Components). Cached per request, so the token is verified once however many callers ask.
 */
export const getSessionUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) {
    return null;
  }
  const authMethods = (claims.amr ?? []).map((entry) =>
    typeof entry === "string" ? entry : entry.method,
  );
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    authMethods,
  };
});

/**
 * Data Access Layer entry point: the only way pages, Server Actions and repositories get the user id.
 * Redirects to /login without a session.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(LOGIN_PATH);
  }
  return user;
}
