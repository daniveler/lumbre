import { afterEach, describe, expect, it, vi } from "vitest";

import type { BookProvider, BookSearch } from "./book-provider";
import {
  CachedBookProvider,
  SEARCH_CACHE_TTL_MS,
  type SearchCacheStore,
  searchCacheKey,
} from "./cached";
import { candidate } from "./test-helpers";

const request: BookSearch = { query: { kind: "text", text: "El bosque oscuro" }, locale: "es" };
const now = new Date("2026-12-31T10:00:00Z");

function memoryStore(initial: Record<string, unknown> = {}) {
  const entries = new Map(Object.entries(initial));
  const store: SearchCacheStore = {
    read: vi.fn(async (key: string) => entries.get(key)),
    write: vi.fn(async ({ key, payload }) => {
      entries.set(key, payload);
    }),
  };
  return store;
}

function inner(results = [candidate()]): BookProvider {
  return { id: "google_books", search: vi.fn(async () => results) };
}

afterEach(() => vi.restoreAllMocks());

describe("searchCacheKey", () => {
  it("is the same for the same search typed differently", () => {
    const other: BookSearch = {
      query: { kind: "text", text: "  el BOSQUE   oscuro" },
      locale: "es",
    };
    expect(searchCacheKey("google_books", other)).toBe(searchCacheKey("google_books", request));
  });

  it("differs by provider, language and kind of query", () => {
    const keys = new Set([
      searchCacheKey("google_books", request),
      searchCacheKey("open_library", request),
      searchCacheKey("google_books", { ...request, locale: "en" }),
      searchCacheKey("google_books", {
        query: { kind: "isbn", isbn13: "9788466659444" },
        locale: "es",
      }),
    ]);
    expect(keys.size).toBe(4);
  });
});

describe("CachedBookProvider", () => {
  it("asks the provider on a miss and keeps the answer for a week", async () => {
    const store = memoryStore();
    const provider = inner();
    expect(
      await new CachedBookProvider(provider, store, { now: () => now }).search(request),
    ).toEqual([candidate()]);
    expect(store.write).toHaveBeenCalledWith({
      key: searchCacheKey("google_books", request),
      provider: "google_books",
      payload: [candidate()],
      expiresAt: new Date(now.getTime() + SEARCH_CACHE_TTL_MS),
    });
  });

  it("answers a hit from the cache without asking the provider", async () => {
    const cachedResults = [candidate({ externalId: "cached" })];
    const provider = inner();
    const store = memoryStore({ [searchCacheKey("google_books", request)]: cachedResults });
    expect(await new CachedBookProvider(provider, store).search(request)).toEqual(cachedResults);
    expect(provider.search).not.toHaveBeenCalled();
  });

  it("caches empty answers too, so repeated searches with no results do not spend quota", async () => {
    const provider = inner([]);
    const cache = new CachedBookProvider(provider, memoryStore());
    await cache.search(request);
    expect(await cache.search(request)).toEqual([]);
    expect(provider.search).toHaveBeenCalledTimes(1);
  });

  it("ignores a cached payload that is not a list of candidates", async () => {
    const provider = inner();
    const store = memoryStore({
      [searchCacheKey("google_books", request)]: [{ title: "old shape" }],
    });
    expect(await new CachedBookProvider(provider, store).search(request)).toEqual([candidate()]);
    expect(provider.search).toHaveBeenCalled();
  });

  it("never caches failures", async () => {
    const store = memoryStore();
    const failing: BookProvider = {
      id: "google_books",
      search: vi.fn(async () => Promise.reject(new Error("down"))),
    };
    await expect(new CachedBookProvider(failing, store).search(request)).rejects.toThrow("down");
    expect(store.write).not.toHaveBeenCalled();
  });

  it("still searches when the cache cannot be read or written", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken: SearchCacheStore = {
      read: async () => Promise.reject(new Error("db down")),
      write: async () => Promise.reject(new Error("db down")),
    };
    expect(await new CachedBookProvider(inner(), broken).search(request)).toEqual([candidate()]);
    expect(console.error).toHaveBeenCalledTimes(2);
  });
});
