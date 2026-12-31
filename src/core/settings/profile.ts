import "server-only";

import { eq } from "drizzle-orm";
import { cache } from "react";

import { getDb } from "@/core/db/client";
import { DEFAULT_PREVIEW_INTERVAL_S, type Theme, themes } from "@/core/db/constants";
import { profiles } from "@/core/db/schema";
import type { FeaturedAppSettings } from "@/core/home/featured";
import { defaultLocale, isLocale, type Locale } from "@/core/i18n/locale";

/** The user's preferences that follow them across devices (`core.profiles`). */
export type ProfileSettings = FeaturedAppSettings & {
  locale: Locale;
  theme: Theme;
  previewIntervalS: number;
};

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  locale: defaultLocale,
  theme: "system",
  previewIntervalS: DEFAULT_PREVIEW_INTERVAL_S,
  featureLastOpened: true,
  featuredModuleId: null,
  lastOpenedModuleId: null,
};

/** Reads the preferences of `userId` (from the session). Cached per request. */
export const getProfileSettings = cache(async (userId: string): Promise<ProfileSettings> => {
  const [row] = await getDb()
    .select({
      locale: profiles.locale,
      theme: profiles.theme,
      previewIntervalS: profiles.previewIntervalS,
      featureLastOpened: profiles.featureLastOpened,
      featuredModuleId: profiles.featuredModuleId,
      lastOpenedModuleId: profiles.lastOpenedModuleId,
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
    featureLastOpened: row.featureLastOpened,
    featuredModuleId: row.featuredModuleId,
    lastOpenedModuleId: row.lastOpenedModuleId,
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

/**
 * Remembers the last app whose pages `userId` (from the session) opened, for the home's featured app. Called after
 * the response (`after`), so a failure is only logged.
 */
export async function recordLastOpenedModule(userId: string, moduleId: string): Promise<void> {
  try {
    await updateProfileSettings(userId, { lastOpenedModuleId: moduleId });
  } catch (cause) {
    console.error("Could not record the last app opened", cause);
  }
}
