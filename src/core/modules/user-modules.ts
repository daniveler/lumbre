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
