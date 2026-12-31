import { z } from "zod";

import {
  type BookCandidate,
  type BookProvider,
  BookProviderError,
  type BookSearch,
  fetchJson,
} from "./book-provider";
import {
  positiveOrNull,
  preferLanguage,
  toPlainText,
  uniqueTexts,
  withoutDuplicates,
  yearOf,
} from "./candidates";
import { toIsbn13 } from "./query";

const API_URL = "https://www.googleapis.com/books/v1/volumes";
const MAX_RESULTS = 20;

const volumesSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        volumeInfo: z
          .object({
            title: z.string(),
            subtitle: z.string(),
            authors: z.array(z.string()),
            publisher: z.string(),
            publishedDate: z.string(),
            description: z.string(),
            industryIdentifiers: z.array(z.object({ type: z.string(), identifier: z.string() })),
            pageCount: z.number(),
            categories: z.array(z.string()),
            imageLinks: z.object({ thumbnail: z.string(), smallThumbnail: z.string() }).partial(),
            language: z.string(),
          })
          .partial(),
      }),
    )
    .optional(),
});

type Volume = NonNullable<z.infer<typeof volumesSchema>["items"]>[number];

/** ISBN-13 if listed, else the ISBN-10 converted. */
function isbnOf(volume: Volume): string | null {
  const ids = volume.volumeInfo.industryIdentifiers ?? [];
  const isbn =
    ids.find(({ type }) => type === "ISBN_13") ?? ids.find(({ type }) => type === "ISBN_10");
  return isbn ? toIsbn13(isbn.identifier) : null;
}

/**
 * HTTPS, without the page-curl effect, and larger than the 128 px thumbnail: `fife` asks for the biggest image
 * Google has within the bounds (sharp in the results grid on high-density screens). Saving asks for more
 * (`coverDownloadUrl`).
 */
function coverOf(volume: Volume): string | null {
  const link =
    volume.volumeInfo.imageLinks?.thumbnail ?? volume.volumeInfo.imageLinks?.smallThumbnail;
  if (!link) {
    return null;
  }
  const url = new URL(link.replace(/^http:\/\//, "https://"));
  url.searchParams.delete("edge");
  url.searchParams.set("fife", "w300-h450");
  return url.protocol === "https:" ? url.toString() : null;
}

/** "Fiction / Science Fiction / General" → "Fiction", "Science Fiction". */
function genresOf(volume: Volume): string[] {
  const parts = (volume.volumeInfo.categories ?? []).flatMap((category) => category.split("/"));
  return uniqueTexts(parts.filter((part) => part.trim().toLowerCase() !== "general"));
}

function toCandidate(volume: Volume): BookCandidate | null {
  const info = volume.volumeInfo;
  const title = info.title?.trim();
  if (!title) {
    return null;
  }
  return {
    source: "google_books",
    externalId: volume.id,
    title,
    subtitle: info.subtitle?.trim() || null,
    authors: uniqueTexts(info.authors ?? []),
    isbn13: isbnOf(volume),
    pageCount: positiveOrNull(info.pageCount),
    publishedYear: yearOf(info.publishedDate),
    language: info.language?.slice(0, 2).toLowerCase() || null,
    publisher: info.publisher?.trim() || null,
    genres: genresOf(volume),
    synopsis: toPlainText(info.description),
    coverUrl: coverOf(volume),
  };
}

/** Google Books volumes search (needs an API key restricted to the Books API). */
export class GoogleBooksProvider implements BookProvider {
  readonly id = "google_books";
  private readonly apiKey: string;
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: { apiKey: string; fetch?: typeof fetch; timeoutMs?: number }) {
    this.apiKey = options.apiKey;
    this.fetchFn = options.fetch ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 5000;
  }

  async search({ query, locale }: BookSearch): Promise<BookCandidate[]> {
    const url = new URL(API_URL);
    url.searchParams.set("q", query.kind === "isbn" ? `isbn:${query.isbn13}` : query.text);
    url.searchParams.set("printType", "books");
    url.searchParams.set("maxResults", String(MAX_RESULTS));
    url.searchParams.set("key", this.apiKey);
    const parsed = volumesSchema.safeParse(
      await fetchJson(this.id, this.fetchFn, url, { timeoutMs: this.timeoutMs }),
    );
    if (!parsed.success) {
      throw new BookProviderError(this.id, "unexpected response");
    }
    const candidates = (parsed.data.items ?? []).flatMap((volume) => toCandidate(volume) ?? []);
    return preferLanguage(withoutDuplicates(candidates), locale);
  }
}
