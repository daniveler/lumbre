import { createHash } from "node:crypto";

import {
  type BookCandidate,
  bookCandidatesSchema,
  type BookProvider,
  type BookSearch,
} from "./book-provider";
import { normaliseText } from "./query";

/** Storage for cached searches (`reading.search_cache`, see `data/search-cache.ts`). */
export interface SearchCacheStore {
  /** The payload if the key is cached and not expired. */
  read(key: string): Promise<unknown>;
  write(entry: { key: string; provider: string; payload: unknown; expiresAt: Date }): Promise<void>;
}

export const SEARCH_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Same provider, same query (ignoring case and spacing) and same language → same key. */
export function searchCacheKey(providerId: string, { query, locale }: BookSearch): string {
  const term = query.kind === "isbn" ? `isbn:${query.isbn13}` : `text:${normaliseText(query.text)}`;
  return createHash("sha256")
    .update(JSON.stringify([providerId, term, locale]))
    .digest("hex");
}

/**
 * Answers repeated searches from the cache for a week, to protect the providers' quotas. Only answers are
 * cached, never failures. A cache that cannot be read or written never breaks a search.
 */
export class CachedBookProvider implements BookProvider {
  readonly id: string;

  constructor(
    private readonly inner: BookProvider,
    private readonly store: SearchCacheStore,
    private readonly options: { ttlMs?: number; now?: () => Date } = {},
  ) {
    this.id = inner.id;
  }

  async search(request: BookSearch): Promise<BookCandidate[]> {
    const key = searchCacheKey(this.inner.id, request);
    try {
      const cached = bookCandidatesSchema.safeParse(await this.store.read(key));
      if (cached.success) {
        return cached.data;
      }
    } catch (cause) {
      console.error("Could not read the book search cache", cause);
    }
    const results = await this.inner.search(request);
    const now = this.options.now?.() ?? new Date();
    try {
      await this.store.write({
        key,
        provider: this.inner.id,
        payload: results,
        expiresAt: new Date(now.getTime() + (this.options.ttlMs ?? SEARCH_CACHE_TTL_MS)),
      });
    } catch (cause) {
      console.error("Could not write the book search cache", cause);
    }
    return results;
  }
}
