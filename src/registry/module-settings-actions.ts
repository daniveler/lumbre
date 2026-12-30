"use server";

import { refresh } from "next/cache";

import { getCurrentUser } from "@/core/auth/current-user";
import { toUserModuleSettings } from "@/core/modules/registry-rules";
import { saveUserModuleSettings } from "@/core/modules/user-modules";
import type { SaveResult } from "@/core/settings/form-state";

import { installedModules } from "./modules";

/**
 * Saves which apps the user has enabled and their order (Settings → Apps). Lives in the registry because only
 * the registry knows the installed modules. Refreshes the page so the sidebar follows at once.
 */
export async function saveModuleSettings(choices: unknown): Promise<SaveResult> {
  const settings = toUserModuleSettings(
    installedModules.map(({ id }) => id),
    choices,
  );
  if (!settings) {
    return { ok: false, error: "invalid" };
  }
  const user = await getCurrentUser();
  try {
    await saveUserModuleSettings(user.id, settings);
  } catch (cause) {
    console.error("Could not save the module settings", cause);
    return { ok: false, error: "unexpected" };
  }
  refresh();
  return { ok: true };
}
