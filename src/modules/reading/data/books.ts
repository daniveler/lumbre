import "server-only";

import { and, eq, or, sql } from "drizzle-orm";

import { getDb } from "@/core/db/client";

import type { NewBook, NewReading } from "../actions/add-book-form";
import { books, readings } from "../db/schema";

export type BookRef = { id: string; title: string; authors: string[] };

const ref = { id: books.id, title: books.title, authors: books.authors };

/** The user's book with the same Google Books id or ISBN (unique per user), if any. */
export async function findBookByIdentifiers(
  userId: string,
  { googleBooksId, isbn13 }: { googleBooksId: string | null; isbn13: string | null },
): Promise<BookRef | null> {
  const matches = [
    ...(googleBooksId ? [eq(books.googleBooksId, googleBooksId)] : []),
    ...(isbn13 ? [eq(books.isbn13, isbn13)] : []),
  ];
  if (matches.length === 0) {
    return null;
  }
  const [row] = await getDb()
    .select(ref)
    .from(books)
    .where(and(eq(books.userId, userId), or(...matches)))
    .limit(1);
  return row ?? null;
}

/** A book of the user's with the same title and first author, ignoring case (manual books). */
export async function findSimilarBook(
  userId: string,
  { title, firstAuthor }: { title: string; firstAuthor: string },
): Promise<BookRef | null> {
  const [row] = await getDb()
    .select(ref)
    .from(books)
    .where(
      and(
        eq(books.userId, userId),
        sql`lower(${books.title}) = lower(${title})`,
        sql`lower(${books.authors}[1]) = lower(${firstAuthor})`,
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Adds a book, and its first reading if any, in one transaction. */
export async function insertBook(
  userId: string,
  {
    id,
    book,
    coverPath,
    reading,
  }: { id: string; book: NewBook; coverPath: string | null; reading: NewReading | null },
): Promise<void> {
  await getDb().transaction(async (tx) => {
    await tx.insert(books).values({
      ...book,
      id,
      userId,
      coverPath,
      // "Añadir libro" shows the series fields (filled from the title when it names one): whatever the user
      // leaves there is their answer, so the book page does not ask again (T-048).
      seriesConfirmed: true,
    });
    if (reading) {
      await tx.insert(readings).values({ ...reading, userId, bookId: id });
    }
  });
}

/** Whether a database error is a unique violation (a book added twice at the same time). */
export function isUniqueViolation(error: unknown): boolean {
  for (let cause = error; cause; cause = (cause as { cause?: unknown }).cause) {
    if ((cause as { code?: unknown }).code === "23505") {
      return true;
    }
  }
  return false;
}
