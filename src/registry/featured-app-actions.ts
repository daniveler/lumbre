"use server";

import { getCurrentUser } from "@/core/auth/current-user";
import type { SaveResult } from "@/core/settings/form-state";
import { updateProfileSettings } from "@/core/settings/profile";
import { parseFeaturedApp } from "@/core/settings/settings-form";

import { installedModules } from "./modules";

/**
 * Saves which app the home features (Settings → Inicio, T-038). Lives in the registry because only the registry
 * knows the installed modules the choice is checked against.
 */
export async function saveFeaturedApp(input: unknown): Promise<SaveResult> {
  const choice = parseFeaturedApp(
    installedModules.map(({ id }) => id),
    input,
  );
  if (!choice) {
    return { ok: false, error: "invalid" };
  }
  const user = await getCurrentUser();
  try {
    await updateProfileSettings(user.id, choice);
  } catch (cause) {
    console.error("Could not save the featured app", cause);
    return { ok: false, error: "unexpected" };
  }
  return { ok: true };
}
