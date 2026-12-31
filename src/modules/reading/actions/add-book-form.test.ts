import { describe, expect, it } from "vitest";

import { type AddBookInput, parseAddBookForm } from "./add-book-form";

const TODAY = "2026-12-31";

function form(fields: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      data.append(name, item);
    }
  }
  return data;
}

const manual = { source: "manual", title: "Blackwater I. La riada", authors: "Michael McDowell" };

const fromGoogle = {
  source: "google_books",
  externalId: "vol-1",
  title: "El bosque oscuro",
  subtitle: "Trilogía de los Tres Cuerpos 2",
  authors: "Cixin Liu",
  isbn13: "9788490697993",
  pageCount: "709",
  publishedYear: "2017",
  language: "es",
  publisher: "Nova",
  genre: ["Fiction", "Science Fiction"],
  synopsis: "La humanidad sabe que una flota llegará.",
  coverUrl: "https://books.google.com/books/content?id=vol-1&fife=w300-h450",
  acquisition: "borrowed",
  priority: "high",
  status: "pending",
};

const parse = (fields: Record<string, string | string[]>) => parseAddBookForm(form(fields), TODAY);

function ok(fields: Record<string, string | string[]>): AddBookInput {
  const result = parse(fields);
  if (!result.ok) {
    throw new Error(`expected a valid form, got ${JSON.stringify(result.errors)}`);
  }
  return result.value;
}

function errors(fields: Record<string, string | string[]>) {
  const result = parse(fields);
  if (result.ok) {
    throw new Error("expected errors");
  }
  return result.errors;
}

describe("parseAddBookForm: the book", () => {
  it("reads a provider result as reviewed by the user", () => {
    expect(ok(fromGoogle)).toEqual({
      book: {
        source: "google_books",
        googleBooksId: "vol-1",
        openLibraryId: null,
        title: "El bosque oscuro",
        subtitle: "Trilogía de los Tres Cuerpos 2",
        authors: ["Cixin Liu"],
        isbn13: "9788490697993",
        pageCount: 709,
        publishedYear: 2017,
        language: "es",
        publisher: "Nova",
        genres: ["Fiction", "Science Fiction"],
        synopsis: "La humanidad sabe que una flota llegará.",
        seriesName: null,
        seriesNumber: null,
        acquisition: "borrowed",
        priority: "high",
      },
      coverUrl: "https://books.google.com/books/content?id=vol-1&fife=w300-h450",
      reading: null,
      confirmDuplicate: false,
    });
  });

  it("keeps the Open Library id in its own column", () => {
    expect(ok({ ...fromGoogle, source: "open_library", externalId: "OL1W" }).book).toMatchObject({
      googleBooksId: null,
      openLibraryId: "OL1W",
    });
  });

  it("reads a manual book with defaults for everything not given", () => {
    expect(ok(manual)).toMatchObject({
      book: {
        source: "manual",
        googleBooksId: null,
        openLibraryId: null,
        title: "Blackwater I. La riada",
        subtitle: null,
        authors: ["Michael McDowell"],
        isbn13: null,
        pageCount: null,
        genres: [],
        acquisition: "bought",
        priority: "medium",
      },
      coverUrl: null,
      reading: null,
    });
  });

  it("splits authors on commas, tidying and dropping repeats", () => {
    expect(
      ok({ ...manual, authors: " Terry Pratchett ,Neil Gaiman, terry pratchett, " }).book.authors,
    ).toEqual(["Terry Pratchett", "Neil Gaiman"]);
  });

  it("requires a title and an author", () => {
    expect(errors({ source: "manual", title: "  ", authors: " , " })).toEqual({
      title: "required",
      authors: "required",
    });
  });

  it("refuses out-of-range numbers and over-long text", () => {
    expect(
      errors({ ...manual, title: "x".repeat(301), pageCount: "0", publishedYear: "2029" }),
    ).toEqual({ title: "tooLong", pageCount: "invalid", publishedYear: "invalid" });
    expect(errors({ ...manual, pageCount: "12.5" })).toEqual({ pageCount: "invalid" });
  });

  it("reads a series with a whole or half number, comma or point", () => {
    expect(ok({ ...manual, seriesName: " Blackwater ", seriesNumber: "1" }).book).toMatchObject({
      seriesName: "Blackwater",
      seriesNumber: "1",
    });
    expect(ok({ ...manual, seriesName: "Mundodisco", seriesNumber: "2,5" }).book.seriesNumber).toBe(
      "2.5",
    );
    expect(errors({ ...manual, seriesName: "Mundodisco", seriesNumber: "2.25" })).toEqual({
      seriesNumber: "invalid",
    });
    expect(errors({ ...manual, seriesNumber: "3" })).toEqual({ seriesName: "required" });
  });

  it("refuses values outside the lists and provider data that does not add up", () => {
    expect(errors({ ...manual, acquisition: "stolen", priority: "urgent" })).toEqual({
      acquisition: "invalid",
      priority: "invalid",
    });
    expect(errors({ ...fromGoogle, externalId: "" })).toEqual({ form: "invalid" });
    expect(errors({ ...fromGoogle, isbn13: "9788490697990" })).toEqual({ form: "invalid" });
    expect(errors({ ...fromGoogle, coverUrl: "javascript:alert(1)" })).toEqual({ form: "invalid" });
    expect(errors({ ...manual, source: "amazon" })).toEqual({ form: "invalid" });
  });

  it("ignores a provider cover the user removed", () => {
    expect(ok({ ...fromGoogle, removeCover: "1" }).coverUrl).toBeNull();
  });

  it("reads the duplicate confirmation", () => {
    expect(ok({ ...manual, confirmDuplicate: "1" }).confirmDuplicate).toBe(true);
  });
});

describe("parseAddBookForm: the reading", () => {
  it("opens a reading when the user is reading it", () => {
    expect(ok({ ...manual, status: "reading", startedOn: "2026-12-20" }).reading).toEqual({
      startedOn: "2026-12-20",
      endedOn: null,
      outcome: null,
      rating: null,
    });
  });

  it("records a finished reading with an optional start and rating", () => {
    expect(ok({ ...manual, status: "read", endedOn: "2026-11-02", rating: "4" }).reading).toEqual({
      startedOn: null,
      endedOn: "2026-11-02",
      outcome: "finished",
      rating: 4,
    });
    expect(
      ok({ ...manual, status: "read", startedOn: "2026-10-01", endedOn: "2026-10-01" }).reading,
    ).toMatchObject({ startedOn: "2026-10-01", rating: null });
  });

  it("ignores reading fields for a pending book", () => {
    expect(
      ok({ ...manual, status: "pending", startedOn: "2026-12-20", rating: "5" }).reading,
    ).toBeNull();
  });

  it("requires the dates each status needs, real and not in the future", () => {
    expect(errors({ ...manual, status: "reading" })).toEqual({ startedOn: "required" });
    expect(errors({ ...manual, status: "read" })).toEqual({ endedOn: "required" });
    expect(errors({ ...manual, status: "reading", startedOn: "2027-01-01" })).toEqual({
      startedOn: "future",
    });
    expect(errors({ ...manual, status: "read", endedOn: "2026-02-30" })).toEqual({
      endedOn: "invalid",
    });
    expect(
      errors({ ...manual, status: "read", startedOn: "2026-10-02", endedOn: "2026-10-01" }),
    ).toEqual({ endedOn: "beforeStart" });
  });

  it("only takes whole ratings from 1 to 5", () => {
    expect(errors({ ...manual, status: "read", endedOn: TODAY, rating: "6" })).toEqual({
      rating: "invalid",
    });
    expect(errors({ ...manual, status: "read", endedOn: TODAY, rating: "3.5" })).toEqual({
      rating: "invalid",
    });
  });

  it("refuses an unknown status", () => {
    expect(errors({ ...manual, status: "abandoned" })).toEqual({ status: "invalid" });
  });
});
