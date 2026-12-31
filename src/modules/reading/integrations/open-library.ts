import { z } from "zod";

import type { Locale } from "@/core/i18n/locale";

import {
  type BookCandidate,
  type BookProvider,
  BookProviderError,
  type BookSearch,
  fetchJson,
} from "./book-provider";
import { positiveOrNull, preferLanguage, uniqueTexts, withoutDuplicates } from "./candidates";
import { toIsbn13 } from "./query";

const API_URL = "https://openlibrary.org/search.json";
const COVERS_URL = "https://covers.openlibrary.org/b/id";
const MAX_RESULTS = 20;
const MAX_GENRES = 5;
const FIELDS = [
  "key",
  "title",
  "subtitle",
  "author_name",
  "isbn",
  "number_of_pages_median",
  "first_publish_year",
  "language",
  "publisher",
  "subject",
  "cover_i",
];
/** Open Library asks API clients to identify themselves. No contact details (see CLAUDE.md on privacy). */
const USER_AGENT = "Lumbre/0.1 (personal reading app)";

/** Open Library uses MARC language codes. */
const LANGUAGES: Record<string, Locale> = { spa: "es", eng: "en" };

const searchSchema = z.object({
  docs: z.array(
    z
      .object({
        key: z.string(),
        title: z.string(),
        subtitle: z.string(),
        author_name: z.array(z.string()),
        isbn: z.array(z.string()),
        number_of_pages_median: z.number(),
        first_publish_year: z.number(),
        language: z.array(z.string()),
        publisher: z.array(z.string()),
        subject: z.array(z.string()),
        cover_i: z.number(),
      })
      .partial()
      .required({ key: true }),
  ),
});

type Doc = z.infer<typeof searchSchema>["docs"][number];

/** The user's language when the work has an edition in it, else the first one we know. */
function languageOf(doc: Doc, locale: Locale): string | null {
  const known = (doc.language ?? []).flatMap((code) => LANGUAGES[code] ?? []);
  return known.includes(locale) ? locale : (known[0] ?? null);
}

/**
 * ISBN registration groups of each language's main market (84: Spain; 0 and 1: English-speaking countries). A work
 * lists the ISBNs of all its editions, so this picks one likely in the user's language.
 */
const ISBN_PREFIXES: Record<Locale, readonly string[]> = { es: ["97884"], en: ["9780", "9781"] };

function isbnOf(doc: Doc, locale: Locale): string | null {
  const isbns = (doc.isbn ?? []).flatMap((isbn) => toIsbn13(isbn) ?? []);
  const preferred = isbns.find((isbn) =>
    ISBN_PREFIXES[locale].some((prefix) => isbn.startsWith(prefix)),
  );
  return preferred ?? isbns[0] ?? null;
}

function toCandidate(doc: Doc, locale: Locale): BookCandidate | null {
  const title = doc.title?.trim();
  if (!title) {
    return null;
  }
  return {
    source: "open_library",
    externalId: doc.key.replace(/^\/works\//, ""),
    title,
    subtitle: doc.subtitle?.trim() || null,
    authors: uniqueTexts(doc.author_name ?? []),
    isbn13: isbnOf(doc, locale),
    pageCount: positiveOrNull(doc.number_of_pages_median),
    publishedYear: doc.first_publish_year ?? null,
    language: languageOf(doc, locale),
    publisher: doc.publisher?.[0]?.trim() || null,
    genres: uniqueTexts(doc.subject ?? []).slice(0, MAX_GENRES),
    synopsis: null,
    coverUrl: doc.cover_i ? `${COVERS_URL}/${doc.cover_i}-L.jpg` : null,
  };
}

/** Open Library search (no key). The fallback when Google Books fails or finds nothing. */
export class OpenLibraryProvider implements BookProvider {
  readonly id = "open_library";
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: { fetch?: typeof fetch; timeoutMs?: number } = {}) {
    this.fetchFn = options.fetch ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 5000;
  }

  async search({ query, locale }: BookSearch): Promise<BookCandidate[]> {
    const url = new URL(API_URL);
    url.searchParams.set("q", query.kind === "isbn" ? `isbn:${query.isbn13}` : query.text);
    url.searchParams.set("fields", FIELDS.join(","));
    url.searchParams.set("lang", locale);
    url.searchParams.set("limit", String(MAX_RESULTS));
    const parsed = searchSchema.safeParse(
      await fetchJson(this.id, this.fetchFn, url, {
        timeoutMs: this.timeoutMs,
        headers: { "User-Agent": USER_AGENT },
      }),
    );
    if (!parsed.success) {
      throw new BookProviderError(this.id, "unexpected response");
    }
    const candidates = parsed.data.docs.flatMap((doc) => toCandidate(doc, locale) ?? []);
    return preferLanguage(withoutDuplicates(candidates), locale);
  }
}
