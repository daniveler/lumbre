"use server";

import { cookies } from "next/headers";

import { isLocale, LOCALE_COOKIE } from "./locale";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/**
 * Switches the interface language by writing the locale cookie (ADR 0008). Called as a Server Action, so
 * Next.js re-renders the page in the new language in the same round trip. Unknown locales are ignored.
 * Saving the choice in the user's profile, so it follows them across devices, comes with Settings (T-031).
 */
export async function setLocale(locale: string): Promise<void> {
  if (!isLocale(locale)) {
    return;
  }
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
    sameSite: "lax",
    httpOnly: true,
  });
}
