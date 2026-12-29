import "server-only";

import { redirect } from "next/navigation";

import { LOGIN_PATH } from "./route-guard";
import { createSupabaseServerClient } from "./supabase-server";

export type CurrentUser = {
  id: string;
  email: string | null;
};

/**
 * Data Access Layer entry point: the only way pages, Server Actions and repositories get the user id.
 * Verifies the JWT (getClaims) instead of trusting the proxy, and redirects to /login without a session.
 * Reads cookies, so callers must render behind a <Suspense> boundary (Cache Components).
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) {
    redirect(LOGIN_PATH);
  }
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}
