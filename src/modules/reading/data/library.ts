import "server-only";

import { asc, eq } from "drizzle-orm";

import { getDb } from "@/core/db/client";

import { DEFAULT_ABANDONED_AFTER_MONTHS } from "../db/constants";
import { books, readings, settings } from "../db/schema";
import { type LibraryBook, toLibraryBook } from "../domain/library";

/** Months without activity before an open reading shows as abandoned (Reading settings, T-054). */
export async function getAbandonedAfterMonths(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ months: settings.abandonedAfterMonths })
    .from(settings)
    .where(eq(settings.userId, userId))
    .limit(1);
  return row?.months ?? DEFAULT_ABANDONED_AFTER_MONTHS;
}

/**
 * Every book in the user's library with its derived status. The whole library at once: a personal library is a
 * few hundred books at most, and having them all in the browser makes filtering and sorting instant.
 */
export async function listLibraryBooks(userId: string, now: Date): Promise<LibraryBook[]> {
  const db = getDb();
  const [bookRows, readingRows, abandonedAfterMonths] = await Promise.all([
    db
      .select({
        id: books.id,
        title: books.title,
        authors: books.authors,
        coverPath: books.coverPath,
        seriesName: books.seriesName,
        seriesNumber: books.seriesNumber,
        acquisition: books.acquisition,
        priority: books.priority,
        genres: books.genres,
        createdAt: books.createdAt,
        lastActivityAt: books.lastActivityAt,
      })
      .from(books)
      .where(eq(books.userId, userId)),
    db
      .select({
        bookId: readings.bookId,
        startedOn: readings.startedOn,
        endedOn: readings.endedOn,
        outcome: readings.outcome,
        rating: readings.rating,
      })
      .from(readings)
      .where(eq(readings.userId, userId))
      .orderBy(asc(readings.createdAt)),
    getAbandonedAfterMonths(userId),
  ]);
  const byBook = Map.groupBy(readingRows, ({ bookId }) => bookId);
  return bookRows.map((book) =>
    toLibraryBook(book, byBook.get(book.id) ?? [], { now, abandonedAfterMonths }),
  );
}
