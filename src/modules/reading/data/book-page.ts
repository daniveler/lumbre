import "server-only";

import { and, asc, eq, sql } from "drizzle-orm";

import { getCipher } from "@/core/crypto";
import { getDb } from "@/core/db/client";

import type { BookDetails, QuoteInput } from "../actions/book-forms";
import { books, quotes, readings } from "../db/schema";
import type { ReadingOutcome } from "../db/constants";
import { getAbandonedAfterMonths } from "./settings";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids come from URLs and forms: anything that is not a UUID cannot be a row (and would make Postgres throw). */
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

export type BookReading = {
  id: string;
  startedOn: string | null;
  endedOn: string | null;
  outcome: ReadingOutcome | null;
  rating: number | null;
  /** Decrypted Markdown, or null. */
  review: string | null;
};

export type BookQuote = { id: string; text: string; page: number | null };

export type BookPageData = BookDetails & {
  id: string;
  coverPath: string | null;
  language: string | null;
  /** The user confirmed or corrected the series (or that there is none), so it is not suggested again (T-048). */
  seriesConfirmed: boolean;
  createdAt: Date;
  lastActivityAt: Date;
  /** Decrypted Markdown, or null. */
  notes: string | null;
  /** Oldest first. */
  readings: BookReading[];
  /** By page, then as added. */
  quotes: BookQuote[];
  abandonedAfterMonths: number;
};

/** Everything the book page shows, decrypted; `null` if the book is not the user's. */
export async function getBookPageData(
  userId: string,
  bookId: string,
): Promise<BookPageData | null> {
  if (!isUuid(bookId)) return null;
  const db = getDb();
  const [[book], readingRows, quoteRows, abandonedAfterMonths] = await Promise.all([
    db
      .select()
      .from(books)
      .where(and(eq(books.userId, userId), eq(books.id, bookId)))
      .limit(1),
    db
      .select({
        id: readings.id,
        startedOn: readings.startedOn,
        endedOn: readings.endedOn,
        outcome: readings.outcome,
        rating: readings.rating,
        reviewEnc: readings.reviewEnc,
      })
      .from(readings)
      .where(and(eq(readings.userId, userId), eq(readings.bookId, bookId)))
      .orderBy(
        sql`coalesce(${readings.startedOn}, ${readings.endedOn}) nulls last`,
        asc(readings.createdAt),
      ),
    db
      .select({ id: quotes.id, textEnc: quotes.textEnc, page: quotes.page })
      .from(quotes)
      .where(and(eq(quotes.userId, userId), eq(quotes.bookId, bookId)))
      .orderBy(sql`${quotes.page} nulls last`, asc(quotes.createdAt)),
    getAbandonedAfterMonths(userId),
  ]);
  if (!book) return null;
  // Only when there is something to decrypt: a book without notes or quotes needs no key.
  const decrypt = (value: string) => getCipher().decrypt(value);
  return {
    id: book.id,
    title: book.title,
    subtitle: book.subtitle,
    authors: book.authors,
    seriesName: book.seriesName,
    seriesNumber: book.seriesNumber === null ? null : String(Number(book.seriesNumber)),
    pageCount: book.pageCount,
    publishedYear: book.publishedYear,
    publisher: book.publisher,
    isbn13: book.isbn13,
    genres: book.genres,
    acquisition: book.acquisition,
    priority: book.priority,
    synopsis: book.synopsis,
    coverPath: book.coverPath,
    language: book.language,
    seriesConfirmed: book.seriesConfirmed,
    createdAt: book.createdAt,
    lastActivityAt: book.lastActivityAt,
    notes: book.notesEnc === null ? null : decrypt(book.notesEnc),
    readings: readingRows.map(({ reviewEnc, ...reading }) => ({
      ...reading,
      review: reviewEnc === null ? null : decrypt(reviewEnc),
    })),
    quotes: quoteRows.map(({ id, textEnc, page }) => ({ id, text: decrypt(textEnc), page })),
    abandonedAfterMonths,
  };
}

const ownBook = (userId: string, bookId: string) =>
  and(eq(books.userId, userId), eq(books.id, bookId));

export type CoverChange = { kind: "keep" } | { kind: "set"; path: string } | { kind: "remove" };

/**
 * Saves "Editar datos" and the cover change. Any change to a book counts as activity (spec: `last_activity_at`).
 * Returns the cover it had before, to remove from Storage, or `null` if the book is not the user's.
 */
export async function updateBookDetails(
  userId: string,
  bookId: string,
  details: BookDetails,
  cover: CoverChange = { kind: "keep" },
): Promise<{ previousCover: string | null } | null> {
  if (!isUuid(bookId)) return null;
  return getDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ coverPath: books.coverPath })
      .from(books)
      .where(ownBook(userId, bookId))
      .for("update");
    if (!current) return null;
    await tx
      .update(books)
      .set({
        ...details,
        ...(cover.kind === "keep" ? {} : { coverPath: cover.kind === "set" ? cover.path : null }),
        // Naming a series confirms it; leaving it blank keeps what the user said before (even "no series").
        ...(details.seriesName !== null && { seriesConfirmed: true }),
        lastActivityAt: sql`now()`,
      })
      .where(ownBook(userId, bookId));
    return { previousCover: current.coverPath };
  });
}

/**
 * The series as the user confirmed or corrected it (T-048); both `null` means the book is not part of one. It is
 * then never suggested again. `false` if the book is not the user's.
 */
export async function confirmBookSeries(
  userId: string,
  bookId: string,
  series: { seriesName: string | null; seriesNumber: string | null },
): Promise<boolean> {
  if (!isUuid(bookId)) return false;
  const updated = await getDb()
    .update(books)
    .set({ ...series, seriesConfirmed: true, lastActivityAt: sql`now()` })
    .where(ownBook(userId, bookId))
    .returning({ id: books.id });
  return updated.length > 0;
}

/** Saves the notes, encrypted (null removes them). */
export async function updateNotes(
  userId: string,
  bookId: string,
  notes: string | null,
): Promise<boolean> {
  if (!isUuid(bookId)) return false;
  const updated = await getDb()
    .update(books)
    .set({
      notesEnc: notes === null ? null : getCipher().encrypt(notes),
      lastActivityAt: sql`now()`,
    })
    .where(ownBook(userId, bookId))
    .returning({ id: books.id });
  return updated.length > 0;
}

function touchBook(tx: Pick<ReturnType<typeof getDb>, "update">, userId: string, bookId: string) {
  return tx
    .update(books)
    .set({ lastActivityAt: sql`now()` })
    .where(ownBook(userId, bookId));
}

/** Adds a quote, encrypted. `false` if the book is not the user's (the composite key refuses it too). */
export async function insertQuote(
  userId: string,
  bookId: string,
  quote: QuoteInput,
): Promise<boolean> {
  if (!isUuid(bookId)) return false;
  return getDb().transaction(async (tx) => {
    const touched = await touchBook(tx, userId, bookId).returning({ id: books.id });
    if (touched.length === 0) return false;
    await tx
      .insert(quotes)
      .values({ userId, bookId, textEnc: getCipher().encrypt(quote.text), page: quote.page });
    return true;
  });
}

/** Edits one of the user's quotes; returns its book, or `null` if there is no such quote. */
export async function updateQuote(
  userId: string,
  quoteId: string,
  quote: QuoteInput,
): Promise<string | null> {
  if (!isUuid(quoteId)) return null;
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(quotes)
      .set({ textEnc: getCipher().encrypt(quote.text), page: quote.page })
      .where(and(eq(quotes.userId, userId), eq(quotes.id, quoteId)))
      .returning({ bookId: quotes.bookId });
    if (!row) return null;
    await touchBook(tx, userId, row.bookId);
    return row.bookId;
  });
}

/** Deletes one of the user's quotes; returns its book, or `null` if there is no such quote. */
export async function deleteQuote(userId: string, quoteId: string): Promise<string | null> {
  if (!isUuid(quoteId)) return null;
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .delete(quotes)
      .where(and(eq(quotes.userId, userId), eq(quotes.id, quoteId)))
      .returning({ bookId: quotes.bookId });
    if (!row) return null;
    await touchBook(tx, userId, row.bookId);
    return row.bookId;
  });
}

/**
 * Deletes the book; its readings and quotes go with it (foreign keys cascade). Returns the cover to remove from
 * Storage, `undefined` if there was no such book.
 */
export async function deleteBook(
  userId: string,
  bookId: string,
): Promise<{ coverPath: string | null } | undefined> {
  if (!isUuid(bookId)) return undefined;
  const [row] = await getDb()
    .delete(books)
    .where(ownBook(userId, bookId))
    .returning({ coverPath: books.coverPath });
  return row;
}
