import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgSchema,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

import {
  ABANDONED_AFTER_MONTHS_MAX,
  ABANDONED_AFTER_MONTHS_MIN,
  acquisitions,
  bookSources,
  DEFAULT_ABANDONED_AFTER_MONTHS,
  priorities,
  RATING_MAX,
  RATING_MIN,
  readingOutcomes,
} from "./constants";

/**
 * `reading` schema: the Reading app's data (docs/specs/reading.md). Every row belongs to one user, whose id
 * the repositories take from the session only. Child rows repeat `user_id` and reference their book by
 * `(book_id, user_id)`, so the database itself refuses a reading or quote attached to another user's book.
 *
 * RLS is enabled on every table with no policies, so the Supabase Data API cannot read or write them; the
 * app reaches them only from the server through Drizzle (ADR 0003, ADR 0004).
 *
 * Columns ending in `_enc` hold text encrypted by `core/crypto` (ADR 0005), never plain text.
 */
export const reading = pgSchema("reading");

export const acquisitionEnum = reading.enum("acquisition", acquisitions);
export const priorityEnum = reading.enum("priority", priorities);
export const bookSourceEnum = reading.enum("book_source", bookSources);
export const readingOutcomeEnum = reading.enum("reading_outcome", readingOutcomes);

const between = (min: number, max: number) => sql.raw(`between ${min} and ${max}`);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

const owner = () =>
  uuid()
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" });

/** A book in one user's library: each user has their own copy, editable without affecting anyone else. */
export const books = reading
  .table(
    "books",
    {
      id: uuid().primaryKey().defaultRandom(),
      userId: owner(),
      title: text().notNull(),
      subtitle: text(),
      authors: text().array().notNull(),
      isbn13: text(),
      googleBooksId: text(),
      openLibraryId: text(),
      pageCount: integer(),
      publishedYear: smallint(),
      language: text(),
      publisher: text(),
      genres: text()
        .array()
        .notNull()
        .default(sql`'{}'::text[]`),
      synopsis: text(),
      /** Path in the `reading-covers` Storage bucket (T-043). */
      coverPath: text(),
      source: bookSourceEnum().notNull(),
      acquisition: acquisitionEnum().notNull().default("bought"),
      priority: priorityEnum().notNull().default("medium"),
      /** Markdown notes, encrypted. */
      notesEnc: text(),
      seriesName: text(),
      /** An omnibus ("Vol. 1-3") keeps its first number; one decimal allows "1.5". */
      seriesNumber: numeric({ precision: 5, scale: 1 }),
      /** The user confirmed or corrected the series, so detection never overwrites it (T-048). */
      seriesConfirmed: boolean().notNull().default(false),
      /** Any change to the book, its readings, notes or quotes, or "Sigo leyéndolo" (T-047). */
      lastActivityAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
      ...timestamps,
    },
    (t) => [
      // Target of the children's (book_id, user_id) foreign keys.
      unique("books_id_user_id_uq").on(t.id, t.userId),
      uniqueIndex("books_user_google_books_id_uq")
        .on(t.userId, t.googleBooksId)
        .where(sql`${t.googleBooksId} is not null`),
      uniqueIndex("books_user_isbn13_uq")
        .on(t.userId, t.isbn13)
        .where(sql`${t.isbn13} is not null`),
      index("books_user_last_activity_idx").on(t.userId, t.lastActivityAt.desc()),
      check("books_title_not_blank", sql`btrim(${t.title}) <> ''`),
      check("books_has_author", sql`cardinality(${t.authors}) >= 1`),
      check("books_isbn13_format", sql`${t.isbn13} ~ '^[0-9]{13}$'`),
      check("books_page_count_positive", sql`${t.pageCount} > 0`),
      check("books_series_number_positive", sql`${t.seriesNumber} > 0`),
    ],
  )
  .enableRLS();

/**
 * Each time a user reads a book; a re-read is a new row. An open reading has no end date and no outcome, and a
 * book has at most one. A rating belongs to a finished reading only.
 */
export const readings = reading
  .table(
    "readings",
    {
      id: uuid().primaryKey().defaultRandom(),
      userId: owner(),
      bookId: uuid().notNull(),
      /** Optional for past readings the user does not remember; an open reading always has one. */
      startedOn: date({ mode: "string" }),
      endedOn: date({ mode: "string" }),
      outcome: readingOutcomeEnum(),
      rating: smallint(),
      /** Markdown review, encrypted. */
      reviewEnc: text(),
      ...timestamps,
    },
    (t) => [
      foreignKey({
        name: "readings_book_fk",
        columns: [t.bookId, t.userId],
        foreignColumns: [books.id, books.userId],
      }).onDelete("cascade"),
      uniqueIndex("readings_one_open_per_book_uq")
        .on(t.bookId)
        .where(sql`${t.endedOn} is null`),
      index("readings_user_ended_on_idx").on(t.userId, t.endedOn),
      check("readings_outcome_iff_ended", sql`(${t.endedOn} is null) = (${t.outcome} is null)`),
      check("readings_open_has_start", sql`${t.endedOn} is not null or ${t.startedOn} is not null`),
      check("readings_dates_in_order", sql`${t.endedOn} >= ${t.startedOn}`),
      check("readings_rating_range", sql`${t.rating} ${between(RATING_MIN, RATING_MAX)}`),
      check("readings_rating_when_finished", sql`${t.rating} is null or ${t.outcome} = 'finished'`),
    ],
  )
  .enableRLS();

/** Quotes the user keeps from a book, encrypted. */
export const quotes = reading
  .table(
    "quotes",
    {
      id: uuid().primaryKey().defaultRandom(),
      userId: owner(),
      bookId: uuid().notNull(),
      textEnc: text().notNull(),
      page: integer(),
      ...timestamps,
    },
    (t) => [
      foreignKey({
        name: "quotes_book_fk",
        columns: [t.bookId, t.userId],
        foreignColumns: [books.id, books.userId],
      }).onDelete("cascade"),
      index("quotes_book_idx").on(t.bookId),
      check("quotes_page_positive", sql`${t.page} > 0`),
    ],
  )
  .enableRLS();

/**
 * Book provider responses (T-042), shared by every user: public catalogue data only, never user data. The key
 * is a hash of the provider and the normalised query.
 */
export const searchCache = reading
  .table(
    "search_cache",
    {
      key: text().primaryKey(),
      provider: text().notNull(),
      payload: jsonb().notNull(),
      expiresAt: timestamp({ withTimezone: true }).notNull(),
      createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [index("search_cache_expires_at_idx").on(t.expiresAt)],
  )
  .enableRLS();

/** The user's Reading settings (T-054). No row yet means the defaults. */
export const settings = reading
  .table(
    "settings",
    {
      userId: uuid()
        .primaryKey()
        .references(() => authUsers.id, { onDelete: "cascade" }),
      abandonedAfterMonths: integer().notNull().default(DEFAULT_ABANDONED_AFTER_MONTHS),
      ...timestamps,
    },
    (t) => [
      check(
        "settings_abandoned_after_months_range",
        sql`${t.abandonedAfterMonths} ${between(ABANDONED_AFTER_MONTHS_MIN, ABANDONED_AFTER_MONTHS_MAX)}`,
      ),
    ],
  )
  .enableRLS();
