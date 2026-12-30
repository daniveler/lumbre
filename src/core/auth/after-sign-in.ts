import "server-only";

import { writeLocaleCookie } from "@/core/i18n/locale-cookie";
import { getProfileSettings } from "@/core/settings/profile";

/**
 * Runs right after any sign-in (password or Google). Mirrors the profile language in the cookie so the pages
 * without a session (e.g. the sign-in page after signing out) use it too. Signing in still works if the
 * profile cannot be read.
 */
export async function afterSignIn(userId: string): Promise<void> {
  try {
    const { locale } = await getProfileSettings(userId);
    await writeLocaleCookie(locale);
  } catch (cause) {
    console.error("Could not apply the profile language at sign-in", cause);
  }
}
