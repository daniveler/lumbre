import { vi } from "vitest";

import type { BookCandidate } from "./book-provider";

/** A `fetch` that answers every request with `body` (JSON) and records the requests. */
export function fakeFetch(body: unknown, init: { status?: number } = {}) {
  return vi.fn<typeof fetch>(
    async () =>
      new Response(JSON.stringify(body), {
        status: init.status ?? 200,
        headers: { "Content-Type": "application/json" },
      }),
  );
}

export function candidate(fields: Partial<BookCandidate> = {}): BookCandidate {
  return {
    source: "google_books",
    externalId: "id-1",
    title: "El bosque oscuro",
    subtitle: null,
    authors: ["Cixin Liu"],
    isbn13: null,
    pageCount: null,
    publishedYear: null,
    language: "es",
    publisher: null,
    genres: [],
    synopsis: null,
    coverUrl: null,
    ...fields,
  };
}
