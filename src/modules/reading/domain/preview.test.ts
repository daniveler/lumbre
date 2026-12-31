import { describe, expect, it } from "vitest";

import type { LibraryBook } from "./library";
import { pickPreviewBooks, READING_NOW_MAX } from "./preview";

function book(fields: Partial<LibraryBook> & Pick<LibraryBook, "id">): LibraryBook {
  return {
    title: fields.id,
    authors: ["Autor"],
    coverPath: null,
    seriesName: null,
    seriesNumber: null,
    acquisition: "bought",
    priority: "medium",
    genres: [],
    status: "pending",
    rating: null,
    finishedOn: null,
    startedOn: null,
    yearsRead: [],
    addedAt: "2026-01-01T00:00:00.000Z",
    lastActivityAt: "2026-01-01T00:00:00.000Z",
    ...fields,
  };
}

const ids = (list: LibraryBook[]) => list.map(({ id }) => id);

describe("pickPreviewBooks", () => {
  it("has nothing to show for an empty library", () => {
    expect(pickPreviewBooks([])).toEqual({ readingNow: [], lastFinished: null, next: null });
  });

  it("shows the books being read, most recent activity first, up to the maximum", () => {
    const reading = Array.from({ length: READING_NOW_MAX + 1 }, (_, i) =>
      book({
        id: `r${i}`,
        status: "reading",
        lastActivityAt: `2026-12-0${i + 1}T10:00:00.000Z`,
      }),
    );
    const { readingNow } = pickPreviewBooks([
      ...reading,
      book({ id: "stale", status: "abandoned", lastActivityAt: "2026-12-31T10:00:00.000Z" }),
    ]);
    expect(ids(readingNow)).toEqual(["r3", "r2", "r1"]);
  });

  it("takes the book finished last, even if it is being read again", () => {
    const { lastFinished } = pickPreviewBooks([
      book({ id: "old", status: "finished", finishedOn: "2026-03-01", rating: 5 }),
      book({ id: "reread", status: "reading", finishedOn: "2026-11-20", rating: 4 }),
      book({ id: "mid", status: "finished", finishedOn: "2026-10-02", rating: 3 }),
      book({ id: "never", status: "abandoned" }),
    ]);
    expect(lastFinished?.id).toBe("reread");
  });

  it("breaks a tie on the finish day with the most recent activity", () => {
    const { lastFinished } = pickPreviewBooks([
      book({
        id: "a",
        status: "finished",
        finishedOn: "2026-11-20",
        lastActivityAt: "2026-11-20T08:00:00.000Z",
      }),
      book({
        id: "b",
        status: "finished",
        finishedOn: "2026-11-20",
        lastActivityAt: "2026-11-20T21:00:00.000Z",
      }),
    ]);
    expect(lastFinished?.id).toBe("b");
  });

  it("suggests the pending book with the highest priority, oldest first", () => {
    const { next } = pickPreviewBooks([
      book({ id: "low", priority: "low", addedAt: "2025-01-01T00:00:00.000Z" }),
      book({ id: "high-new", priority: "high", addedAt: "2026-06-01T00:00:00.000Z" }),
      book({ id: "high-old", priority: "high", addedAt: "2026-02-01T00:00:00.000Z" }),
      book({
        id: "done",
        priority: "high",
        status: "finished",
        addedAt: "2024-01-01T00:00:00.000Z",
      }),
      book({ id: "reading", priority: "high", status: "reading" }),
    ]);
    expect(next?.id).toBe("high-old");
  });

  it("has no next book when nothing is pending", () => {
    expect(pickPreviewBooks([book({ id: "a", status: "finished" })]).next).toBeNull();
  });
});
