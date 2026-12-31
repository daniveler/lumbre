import { priorities } from "../db/constants";
import type { LibraryBook } from "./library";

/** Books on the "Leyendo ahora" slide (docs/specs/reading.md, "Home preview"). */
export const READING_NOW_MAX = 3;

export type PreviewBooks = {
  /** Books being read (not abandoned), most recent activity first. */
  readingNow: LibraryBook[];
  /** The book with the latest finished reading, whatever its status now (it may be a re-read). */
  lastFinished: LibraryBook | null;
  /** The first pending book: highest priority, then the one added first. Until T-050 ranks the backlog. */
  next: LibraryBook | null;
};

/** ISO strings sort as text; newest first. */
const newestFirst = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);

/** What the home slides of Reading show, picked from the library. */
export function pickPreviewBooks(books: readonly LibraryBook[]): PreviewBooks {
  const readingNow = books
    .filter((book) => book.status === "reading")
    .sort((a, b) => newestFirst(a.lastActivityAt, b.lastActivityAt))
    .slice(0, READING_NOW_MAX);

  const lastFinished =
    books
      .filter((book) => book.finishedOn !== null)
      .sort(
        (a, b) =>
          newestFirst(a.finishedOn!, b.finishedOn!) ||
          newestFirst(a.lastActivityAt, b.lastActivityAt),
      )[0] ?? null;

  const next =
    books
      .filter((book) => book.status === "pending")
      .sort(
        (a, b) =>
          priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
          -newestFirst(a.addedAt, b.addedAt),
      )[0] ?? null;

  return { readingNow, lastFinished, next };
}
