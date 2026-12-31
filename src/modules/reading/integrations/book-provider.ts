import { z } from "zod";

import type { Locale } from "@/core/i18n/locale";

import type { BookQuery } from "./query";

/**
 * Port for finding books to add (docs/specs/reading.md, T-042). Implementations: Google Books, Open Library, a
 * fallback chain, a cache in front of any of them and a fake for tests, E2E and the demo. Server-only: keys and
 * provider calls never reach the browser.
 */
export interface BookProvider {
  /** Stable id, part of cache keys and logs. */
  readonly id: string;
  /** Resolves with the matches (possibly none); rejects with `BookProviderError` when the provider fails. */
  search(request: BookSearch): Promise<BookCandidate[]>;
}

export type BookSearch = {
  query: BookQuery;
  /** Editions in this language come first. */
  locale: Locale;
};

/** A provider's result: public catalogue data the user reviews before saving it as their own copy. */
export const bookCandidateSchema = z.object({
  source: z.enum(["google_books", "open_library"]),
  /** The provider's id for the book (Google Books volume id, Open Library work id). */
  externalId: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().nullable(),
  authors: z.array(z.string()),
  isbn13: z
    .string()
    .regex(/^\d{13}$/)
    .nullable(),
  pageCount: z.number().int().positive().nullable(),
  publishedYear: z.number().int().nullable(),
  /** ISO 639-1 code (`es`), when known. */
  language: z.string().nullable(),
  publisher: z.string().nullable(),
  genres: z.array(z.string()),
  /** Plain text, no markup. */
  synopsis: z.string().nullable(),
  /** HTTPS image URL; T-043 copies the image to Storage when the book is saved. */
  coverUrl: z.url().nullable(),
});

export type BookCandidate = z.infer<typeof bookCandidateSchema>;

export const bookCandidatesSchema = z.array(bookCandidateSchema);

/** A provider could not answer (network, HTTP error, unexpected response). The message has no user data. */
export class BookProviderError extends Error {
  constructor(
    readonly provider: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(`${provider}: ${message}`, options);
    this.name = "BookProviderError";
  }
}

/** Calls `fetch` with a timeout and turns any failure into a `BookProviderError`. */
export async function fetchJson(
  provider: string,
  fetchFn: typeof fetch,
  url: URL,
  { timeoutMs, headers }: { timeoutMs: number; headers?: Record<string, string> },
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchFn(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  } catch (cause) {
    throw new BookProviderError(provider, "request failed", { cause });
  }
  if (!response.ok) {
    throw new BookProviderError(provider, `HTTP ${response.status}`);
  }
  try {
    return await response.json();
  } catch (cause) {
    throw new BookProviderError(provider, "invalid JSON", { cause });
  }
}
