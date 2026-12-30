"use server";

import { getCurrentUser } from "@/core/auth/current-user";
import { updateProfileSettings } from "@/core/settings/profile";

import { isLocale } from "./locale";
import { writeLocaleCookie } from "./locale-cookie";

/**
 * Switches the interface language: saves it in the profile, so it follows the user to other devices at their
 * next sign-in, and writes the locale cookie. As a Server Action, Next.js re-renders the page in the new
 * language in the same round trip. Unknown locales are ignored.
 */
export async function setLocale(locale: string): Promise<{ ok: boolean }> {
  if (!isLocale(locale)) {
    return { ok: false };
  }
  const user = await getCurrentUser();
  await updateProfileSettings(user.id, { locale });
  await writeLocaleCookie(locale);
  return { ok: true };
}
