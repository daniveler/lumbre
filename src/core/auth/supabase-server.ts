import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { getSupabasePublicEnv } from "./supabase-env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers. Create one per request;
 * never share it. Used for Auth and Storage (files, with the user's session so bucket policies apply);
 * application data goes through Drizzle (ADR 0004).
 */
export async function createSupabaseServerClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();
  // The Auth client reads the clock as soon as it is created (session expiry checks), so everything that
  // uses it must run at request time, never in a prerender (Cache Components).
  await io();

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
