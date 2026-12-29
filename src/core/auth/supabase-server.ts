import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabasePublicEnv } from "./supabase-env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers. Create one per request;
 * never share it. Used for Auth only: application data goes through Drizzle (ADR 0004).
 */
export async function createSupabaseServerClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only. Safe to ignore: the proxy
          // refreshes the session and writes the cookies on every request.
        }
      },
    },
  });
}
