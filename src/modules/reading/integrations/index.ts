import "server-only";

import { searchCacheStore } from "../data/search-cache";
import type { BookProvider } from "./book-provider";
import { CachedBookProvider } from "./cached";
import { FakeBookProvider } from "./fake";
import { FallbackBookProvider } from "./fallback";
import { GoogleBooksProvider } from "./google-books";
import { OpenLibraryProvider } from "./open-library";

export type { BookCandidate, BookProvider, BookSearch } from "./book-provider";
export { BookProviderError } from "./book-provider";
export { type BookQuery, parseBookQuery } from "./query";

let cached: BookProvider | undefined;

/**
 * The book provider for this environment:
 * - `READING_BOOK_PROVIDER=fake`: the fixed fake catalogue (E2E, CI and, from T-061, the demo).
 * - otherwise Google Books (when `GOOGLE_BOOKS_API_KEY` is set), then Open Library, each behind the cache.
 */
export function getBookProvider(): BookProvider {
  if (cached) {
    return cached;
  }
  if (process.env.READING_BOOK_PROVIDER === "fake") {
    cached = new FakeBookProvider();
    return cached;
  }
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
  cached = new FallbackBookProvider([
    ...(apiKey
      ? [new CachedBookProvider(new GoogleBooksProvider({ apiKey }), searchCacheStore)]
      : []),
    new CachedBookProvider(new OpenLibraryProvider(), searchCacheStore),
  ]);
  return cached;
}
