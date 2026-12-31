import "server-only";

import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";

import { getCurrentUser } from "@/core/auth/current-user";
import { orderUserModules, resolveUserModules } from "@/core/modules/registry-rules";
import { listUserModuleSettings } from "@/core/modules/user-modules";
import { getProfileSettings, recordLastOpenedModule } from "@/core/settings/profile";

import { type InstalledModule, installedModules, type ModuleId } from "./modules";

/**
 * The signed-in user's apps, enabled and in their order. Reads the session and the database, so render callers
 * behind <Suspense>. Cached per request: the sidebar and the pages share one query.
 */
export const getEnabledModules = cache(async (): Promise<InstalledModule[]> => {
  return resolveUserModules(installedModules, await getUserModuleSettings());
});

/** Every installed module with the user's choice, in their order (Settings → Apps). */
export async function getModuleChoices(): Promise<
  { definition: InstalledModule; enabled: boolean }[]
> {
  return orderUserModules(installedModules, await getUserModuleSettings());
}

const getUserModuleSettings = cache(async () => {
  const user = await getCurrentUser();
  return listUserModuleSettings(user.id);
});

/**
 * Guard for a module's pages: a disabled app is "not found", as if it were not installed. It also remembers the
 * app as the last one opened (home's featured app, T-038), after the response and only when it changes.
 */
export async function requireEnabledModule(id: ModuleId): Promise<InstalledModule> {
  const enabled = (await getEnabledModules()).find((definition) => definition.id === id);
  if (!enabled) {
    notFound();
  }
  const user = await getCurrentUser();
  const { lastOpenedModuleId } = await getProfileSettings(user.id);
  if (lastOpenedModuleId !== id) {
    after(() => recordLastOpenedModule(user.id, id));
  }
  return enabled;
}
