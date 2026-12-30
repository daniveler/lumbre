import "server-only";

import { eq } from "drizzle-orm";
import { cache } from "react";

import { getDb } from "@/core/db/client";
import { DEFAULT_PREVIEW_INTERVAL_S, type Theme, themes } from "@/core/db/constants";
import { profiles } from "@/core/db/schema";
import { defaultLocale, isLocale, type Locale } from "@/core/i18n/locale";

/** The user's preferences that follow them across devices (`core.profiles`). */
export type ProfileSettings = {
  locale: Locale;
  theme: Theme;
  previewIntervalS: number;
};

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  locale: defaultLocale,
  theme: "system",
  previewIntervalS: DEFAULT_PREVIEW_INTERVAL_S,
};

/** Reads the preferences of `userId` (from the session). Cached per request. */
export const getProfileSettings = cache(async (userId: string): Promise<ProfileSettings> => {
  const [row] = await getDb()
    .select({
      locale: profiles.locale,
      theme: profiles.theme,
      previewIntervalS: profiles.previewIntervalS,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (!row) {
    return DEFAULT_PROFILE_SETTINGS;
  }
  return {
    locale: isLocale(row.locale) ? row.locale : defaultLocale,
    theme: (themes as readonly string[]).includes(row.theme) ? row.theme : "system",
    previewIntervalS: row.previewIntervalS,
  };
});

/**
 * Saves some preferences of `userId` (from the session). The profile row is created by a trigger when the
 * account is created; the upsert only covers an account that predates the trigger.
 */
export async function updateProfileSettings(
  userId: string,
  changes: Partial<ProfileSettings>,
): Promise<void> {
  if (Object.keys(changes).length === 0) {
    return;
  }
  await getDb()
    .insert(profiles)
    .values({ userId, ...changes })
    .onConflictDoUpdate({ target: profiles.userId, set: changes });
}
