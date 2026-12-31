import {
  type Acquisition,
  acquisitions,
  type Priority,
  type ReadingOutcome,
} from "../db/constants";
import { type BookStatus, bookStatuses, deriveStatus } from "./status";

/** A book as the library shows it (T-044): plain data, safe to send to the browser. */
export type LibraryBook = {
  id: string;
  title: string;
  authors: string[];
  coverPath: string | null;
  seriesName: string | null;
  seriesNumber: string | null;
  acquisition: Acquisition;
  priority: Priority;
  genres: string[];
  status: BookStatus;
  /** Rating of the last finished reading. */
  rating: number | null;
  /** End of the last finished reading (`YYYY-MM-DD`). */
  finishedOn: string | null;
  /** Start of the open reading, if any. */
  startedOn: string | null;
  /** Years with a finished reading, newest first ("Año leído"). */
  yearsRead: number[];
  /** When the book was added to the library (ISO timestamp). */
  addedAt: string;
  lastActivityAt: string;
};

type BookRow = Omit<
  LibraryBook,
  "status" | "rating" | "finishedOn" | "startedOn" | "yearsRead" | "addedAt" | "lastActivityAt"
> & {
  createdAt: Date;
  lastActivityAt: Date;
};

type ReadingRow = {
  startedOn: string | null;
  endedOn: string | null;
  outcome: ReadingOutcome | null;
  rating: number | null;
};

export function toLibraryBook(
  { createdAt, ...book }: BookRow,
  readings: readonly ReadingRow[],
  options: { now: Date; abandonedAfterMonths: number },
): LibraryBook {
  const finished = readings
    .filter((reading) => reading.outcome === "finished" && reading.endedOn)
    .sort((a, b) => b.endedOn!.localeCompare(a.endedOn!));
  const last = finished[0];
  return {
    ...book,
    seriesNumber: book.seriesNumber === null ? null : String(Number(book.seriesNumber)),
    status: deriveStatus(readings, book.lastActivityAt, options),
    rating: last?.rating ?? null,
    finishedOn: last?.endedOn ?? null,
    startedOn: readings.find((reading) => reading.endedOn === null)?.startedOn ?? null,
    yearsRead: [...new Set(finished.map(({ endedOn }) => Number(endedOn!.slice(0, 4))))],
    addedAt: createdAt.toISOString(),
    lastActivityAt: book.lastActivityAt.toISOString(),
  };
}

export const librarySorts = ["activity", "title", "author", "rating", "finished"] as const;
export type LibrarySort = (typeof librarySorts)[number];

export type StatusFilter = "all" | BookStatus;

export type LibraryFilters = {
  q: string;
  status: StatusFilter;
  acquisitions: Acquisition[];
  genre: string | null;
  author: string | null;
  year: number | null;
  sort: LibrarySort;
};

export const defaultLibraryFilters: LibraryFilters = {
  q: "",
  status: "all",
  acquisitions: [],
  genre: null,
  author: null,
  year: null,
  sort: "activity",
};

const MAX_PARAM = 200;

/** Reads the filters from the library's URL; anything unknown falls back to the default. */
export function parseLibraryFilters(params: URLSearchParams): LibraryFilters {
  const text = (name: string) => params.get(name)?.slice(0, MAX_PARAM) || null;
  const status = text("status");
  const sort = text("sort");
  const year = Number(text("year"));
  return {
    q: text("q") ?? "",
    status:
      status && (bookStatuses as readonly string[]).includes(status)
        ? (status as BookStatus)
        : "all",
    acquisitions: (text("acq")?.split(",") ?? []).filter((value): value is Acquisition =>
      (acquisitions as readonly string[]).includes(value),
    ),
    genre: text("genre"),
    author: text("author"),
    year: Number.isInteger(year) && year > 0 ? year : null,
    sort:
      sort && (librarySorts as readonly string[]).includes(sort)
        ? (sort as LibrarySort)
        : "activity",
  };
}

/** The query string for some filters (without "?"), only with what differs from the defaults. */
export function libraryFiltersToQuery(filters: LibraryFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.acquisitions.length > 0) params.set("acq", filters.acquisitions.join(","));
  if (filters.genre) params.set("genre", filters.genre);
  if (filters.author) params.set("author", filters.author);
  if (filters.year) params.set("year", String(filters.year));
  if (filters.sort !== "activity") params.set("sort", filters.sort);
  return params.toString();
}

/** Lowercase, without accents, spaces collapsed: what the search compares. */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Every filter but the status (the status facets count with the rest applied). */
function matchesOtherFilters(book: LibraryBook, filters: LibraryFilters): boolean {
  const words = fold(filters.q).split(" ").filter(Boolean);
  if (words.length > 0) {
    const haystack = fold(`${book.title} ${book.authors.join(" ")}`);
    if (!words.every((word) => haystack.includes(word))) return false;
  }
  if (filters.acquisitions.length > 0 && !filters.acquisitions.includes(book.acquisition))
    return false;
  if (filters.genre && !book.genres.includes(filters.genre)) return false;
  if (filters.author && !book.authors.includes(filters.author)) return false;
  if (filters.year && !book.yearsRead.includes(filters.year)) return false;
  return true;
}

export function statusCounts(
  books: readonly LibraryBook[],
  filters: LibraryFilters,
): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    all: 0,
    reading: 0,
    pending: 0,
    finished: 0,
    abandoned: 0,
  };
  for (const book of books) {
    if (matchesOtherFilters(book, filters)) {
      counts.all++;
      counts[book.status]++;
    }
  }
  return counts;
}

/** Newest first, with books lacking the value at the end. */
const descending = (a: string | number | null, b: string | number | null) =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? 1 : -1;

/**
 * The books for the list or grid: filtered and sorted. Under "Todos", the books being read are left out: the
 * "Leyendo ahora" cards above already show them.
 */
export function listBooks(
  books: readonly LibraryBook[],
  filters: LibraryFilters,
  collator: Intl.Collator,
): LibraryBook[] {
  const byTitle = (a: LibraryBook, b: LibraryBook) => collator.compare(a.title, b.title);
  const compare: Record<LibrarySort, (a: LibraryBook, b: LibraryBook) => number> = {
    activity: (a, b) => descending(a.lastActivityAt, b.lastActivityAt) || byTitle(a, b),
    title: byTitle,
    author: (a, b) => collator.compare(a.authors[0] ?? "", b.authors[0] ?? "") || byTitle(a, b),
    rating: (a, b) => descending(a.rating, b.rating) || byTitle(a, b),
    finished: (a, b) => descending(a.finishedOn, b.finishedOn) || byTitle(a, b),
  };
  return books
    .filter((book) =>
      filters.status === "all" ? book.status !== "reading" : book.status === filters.status,
    )
    .filter((book) => matchesOtherFilters(book, filters))
    .sort(compare[filters.sort]);
}

/** What the genre, author and year selects offer: what is in the library. */
export function filterOptions(books: readonly LibraryBook[], collator: Intl.Collator) {
  const unique = (values: string[]) => [...new Set(values)].sort(collator.compare);
  return {
    genres: unique(books.flatMap(({ genres }) => genres)),
    authors: unique(books.flatMap(({ authors }) => authors)),
    years: [...new Set(books.flatMap(({ yearsRead }) => yearsRead))].sort((a, b) => b - a),
  };
}
