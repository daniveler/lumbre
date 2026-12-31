import type { LibraryBook } from "../../domain/library";

/** "Michael McDowell · Blackwater 2": the authors and, when known, the series and number. */
export function authorLine(book: LibraryBook): string {
  const series = book.seriesName && [book.seriesName, book.seriesNumber].filter(Boolean).join(" ");
  return [book.authors.join(", "), series].filter(Boolean).join(" · ");
}

export const bookHref = (id: string) => `/apps/reading/books/${id}`;
