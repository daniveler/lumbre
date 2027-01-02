import "server-only";

import { and, eq, exists, isNull, sql } from "drizzle-orm";

import { getCipher } from "@/core/crypto";
import { getDb } from "@/core/db/client";

import type { ReadingInput } from "../actions/reading-forms";
import type { ReadingOutcome } from "../db/constants";
import { books, readings } from "../db/schema";
import { isUniqueViolation } from "./books";
import { isUuid } from "./book-page";

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

const encryptReview = (review: string | null) =>
  review === null ? null : getCipher().encrypt(review);

/** Any change to a reading is activity on its book (spec, `last_activity_at`). */
function touchBook(tx: Tx, userId: string, bookId: string) {
  return tx
    .update(books)
    .set({ lastActivityAt: sql`now()` })
    .where(and(eq(books.userId, userId), eq(books.id, bookId)))
    .returning({ id: books.id });
}

export type ReadingRef = {
  id: string;
  bookId: string;
  startedOn: string | null;
  endedOn: string | null;
  outcome: ReadingOutcome | null;
};

/** One of the user's readings (what the forms need to validate a change), or `null`. */
export async function findReading(userId: string, readingId: string): Promise<ReadingRef | null> {
  if (!isUuid(readingId)) return null;
  const [row] = await getDb()
    .select({
      id: readings.id,
      bookId: readings.bookId,
      startedOn: readings.startedOn,
      endedOn: readings.endedOn,
      outcome: readings.outcome,
    })
    .from(readings)
    .where(and(eq(readings.userId, userId), eq(readings.id, readingId)))
    .limit(1);
  return row ?? null;
}

/** The book's open reading, if any. */
export async function findOpenReading(userId: string, bookId: string): Promise<ReadingRef | null> {
  if (!isUuid(bookId)) return null;
  const [row] = await getDb()
    .select({
      id: readings.id,
      bookId: readings.bookId,
      startedOn: readings.startedOn,
      endedOn: readings.endedOn,
      outcome: readings.outcome,
    })
    .from(readings)
    .where(and(eq(readings.userId, userId), eq(readings.bookId, bookId), isNull(readings.endedOn)))
    .limit(1);
  return row ?? null;
}

export type InsertReadingResult = "ok" | "notFound" | "alreadyOpen";

/**
 * Adds a reading to the user's book: open ("Empezar a leer", "Volver a leer") when it has no end, finished
 * ("Añadir una lectura anterior") when it has. A book has at most one open reading (unique index).
 */
export async function insertReading(
  userId: string,
  bookId: string,
  input: ReadingInput,
): Promise<InsertReadingResult> {
  if (!isUuid(bookId)) return "notFound";
  try {
    return await getDb().transaction(async (tx) => {
      if ((await touchBook(tx, userId, bookId)).length === 0) return "notFound";
      await tx.insert(readings).values({
        userId,
        bookId,
        startedOn: input.startedOn,
        endedOn: input.endedOn,
        outcome: input.endedOn === null ? null : "finished",
        rating: input.endedOn === null ? null : input.rating,
        reviewEnc: encryptReview(input.review),
      });
      return "ok";
    });
  } catch (cause) {
    if (isUniqueViolation(cause)) return "alreadyOpen";
    throw cause;
  }
}

/**
 * "Terminar" / "Abandonar": ends the open reading with that outcome. Only a finished reading keeps stars.
 * `false` if it is no longer open.
 */
export async function endReading(
  userId: string,
  readingId: string,
  outcome: ReadingOutcome,
  input: ReadingInput,
): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .update(readings)
      .set({
        endedOn: input.endedOn,
        outcome,
        rating: outcome === "finished" ? input.rating : null,
        reviewEnc: encryptReview(input.review),
      })
      .where(and(eq(readings.userId, userId), eq(readings.id, readingId), isNull(readings.endedOn)))
      .returning({ bookId: readings.bookId });
    if (!row) return false;
    await touchBook(tx, userId, row.bookId);
    return true;
  });
}

/**
 * "Sigo leyéndolo": only marks activity on a book with an open reading, so it shows as being read again.
 * `false` if the book is not the user's or nothing is open any more.
 */
export async function markStillReading(userId: string, bookId: string): Promise<boolean> {
  if (!isUuid(bookId)) return false;
  const touched = await getDb()
    .update(books)
    .set({ lastActivityAt: sql`now()` })
    .where(
      and(
        eq(books.userId, userId),
        eq(books.id, bookId),
        exists(
          getDb()
            .select({ id: readings.id })
            .from(readings)
            .where(and(eq(readings.bookId, books.id), isNull(readings.endedOn))),
        ),
      ),
    )
    .returning({ id: books.id });
  return touched.length > 0;
}

/** Edits a reading's dates, stars and review (its outcome stays). `false` if there is no such reading. */
export async function updateReading(
  userId: string,
  reading: ReadingRef,
  input: ReadingInput,
): Promise<boolean> {
  const open = reading.endedOn === null;
  return getDb().transaction(async (tx) => {
    const updated = await tx
      .update(readings)
      .set({
        startedOn: input.startedOn,
        ...(open ? {} : { endedOn: input.endedOn, rating: input.rating }),
        reviewEnc: encryptReview(input.review),
      })
      .where(
        and(
          eq(readings.userId, userId),
          eq(readings.id, reading.id),
          // Ended in another tab since the form opened: refuse rather than reopen or mis-date it.
          open ? isNull(readings.endedOn) : sql`${readings.endedOn} is not null`,
        ),
      )
      .returning({ id: readings.id });
    if (updated.length === 0) return false;
    await touchBook(tx, userId, reading.bookId);
    return true;
  });
}

/** Deletes one of the user's readings. `false` if there is no such reading. */
export async function deleteReading(userId: string, readingId: string): Promise<boolean> {
  if (!isUuid(readingId)) return false;
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .delete(readings)
      .where(and(eq(readings.userId, userId), eq(readings.id, readingId)))
      .returning({ bookId: readings.bookId });
    if (!row) return false;
    await touchBook(tx, userId, row.bookId);
    return true;
  });
}
