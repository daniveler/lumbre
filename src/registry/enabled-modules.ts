import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { getCurrentUser } from "@/core/auth/current-user";
import { resolveUserModules } from "@/core/modules/registry-rules";
import { listUserModuleSettings } from "@/core/modules/user-modules";

import { type InstalledModule, installedModules, type ModuleId } from "./modules";

/**
 * The signed-in user's apps, enabled and in their order. Reads the session and the database, so render callers
 * behind <Suspense>. Cached per request: the sidebar and the pages share one query.
 */
export const getEnabledModules = cache(async (): Promise<InstalledModule[]> => {
  const user = await getCurrentUser();
  return resolveUserModules(installedModules, await listUserModuleSettings(user.id));
});

/** Guard for a module's pages: a disabled app is "not found", as if it were not installed. */
export async function requireEnabledModule(id: ModuleId): Promise<InstalledModule> {
  const enabled = (await getEnabledModules()).find((definition) => definition.id === id);
  if (!enabled) {
    notFound();
  }
  return enabled;
}
