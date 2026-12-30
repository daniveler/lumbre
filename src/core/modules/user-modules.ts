import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/core/db/client";
import { userModules } from "@/core/db/schema";

import type { UserModuleSetting } from "./registry-rules";

/** The user's saved module choices. `userId` must come from the session (`getCurrentUser`). */
export async function listUserModuleSettings(userId: string): Promise<UserModuleSetting[]> {
  return getDb()
    .select({
      moduleId: userModules.moduleId,
      enabled: userModules.enabled,
      position: userModules.position,
    })
    .from(userModules)
    .where(eq(userModules.userId, userId));
}

/** Replaces the user's module choices (one row per installed module) in a single transaction. */
export async function saveUserModuleSettings(
  userId: string,
  settings: readonly UserModuleSetting[],
): Promise<void> {
  await getDb().transaction(async (tx) => {
    for (const { moduleId, enabled, position } of settings) {
      await tx
        .insert(userModules)
        .values({ userId, moduleId, enabled, position })
        .onConflictDoUpdate({
          target: [userModules.userId, userModules.moduleId],
          set: { enabled, position },
        });
    }
  });
}
