import "server-only";

import { eq, sql } from "drizzle-orm";

import { getDb } from "@/core/db/client";

import { DEFAULT_ABANDONED_AFTER_MONTHS } from "../db/constants";
import { settings } from "../db/schema";

/** Months without activity before an open reading shows as abandoned (Reading settings, T-054). */
export async function getAbandonedAfterMonths(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ months: settings.abandonedAfterMonths })
    .from(settings)
    .where(eq(settings.userId, userId))
    .limit(1);
  return row?.months ?? DEFAULT_ABANDONED_AFTER_MONTHS;
}

/** Saves the threshold, creating the user's settings row the first time. */
export async function saveAbandonedAfterMonths(userId: string, months: number): Promise<void> {
  await getDb()
    .insert(settings)
    .values({ userId, abandonedAfterMonths: months })
    .onConflictDoUpdate({
      target: settings.userId,
      set: { abandonedAfterMonths: months, updatedAt: sql`now()` },
    });
}
