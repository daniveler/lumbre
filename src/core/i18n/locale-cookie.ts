import "server-only";

import { cookies } from "next/headers";

import { LOCALE_COOKIE, type Locale } from "./locale";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/**
 * Mirrors the user's language (saved in their profile) in the cookie that picks the locale of each request
 * (ADR 0008). Only Server Actions and Route Handlers can write cookies.
 */
export async function writeLocaleCookie(locale: Locale): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
    sameSite: "lax",
    httpOnly: true,
  });
}
