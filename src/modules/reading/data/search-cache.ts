import "server-only";

import { and, eq, gt, sql } from "drizzle-orm";

import { getDb } from "@/core/db/client";

import { searchCache } from "../db/schema";
import type { SearchCacheStore } from "../integrations/cached";

/**
 * `reading.search_cache` through Drizzle. Shared by every user on purpose: it holds public catalogue data only
 * (provider answers), keyed by a hash of the query, never anything about who searched.
 */
export const searchCacheStore: SearchCacheStore = {
  async read(key) {
    const [row] = await getDb()
      .select({ payload: searchCache.payload })
      .from(searchCache)
      .where(and(eq(searchCache.key, key), gt(searchCache.expiresAt, sql`now()`)))
      .limit(1);
    return row?.payload;
  },

  async write({ key, provider, payload, expiresAt }) {
    await getDb()
      .insert(searchCache)
      .values({ key, provider, payload, expiresAt })
      .onConflictDoUpdate({
        target: searchCache.key,
        set: { provider, payload, expiresAt, createdAt: sql`now()` },
      });
  },
};
