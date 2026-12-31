import { describe, expect, it } from "vitest";

import {
  defaultLibraryFilters,
  filterOptions,
  type LibraryBook,
  type LibraryFilters,
  libraryFiltersToQuery,
  listBooks,
  parseLibraryFilters,
  statusCounts,
  toLibraryBook,
} from "./library";

const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

function book(fields: Partial<LibraryBook> & Pick<LibraryBook, "id" | "title">): LibraryBook {
  return {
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

const books: LibraryBook[] = [
  book({
    id: "riada",
    title: "Blackwater I. La riada",
    authors: ["Michael McDowell"],
    genres: ["Terror"],
    status: "finished",
    rating: 5,
    finishedOn: "2026-11-28",
    yearsRead: [2026],
    lastActivityAt: "2026-11-28T10:00:00.000Z",
  }),
  book({
    id: "frank",
    title: "Frankenstein",
    authors: ["Mary Shelley"],
    genres: ["Terror", "Ciencia ficción"],
    status: "finished",
    rating: 4,
    finishedOn: "2025-08-14",
    yearsRead: [2023, 2025],
    acquisition: "library",
    lastActivityAt: "2025-08-14T10:00:00.000Z",
  }),
  book({
    id: "cronica",
    title: "Crónica de una muerte anunciada",
    authors: ["Gabriel García Márquez"],
    status: "reading",
    startedOn: "2026-12-02",
    lastActivityAt: "2026-12-20T10:00:00.000Z",
  }),
  book({
    id: "bosque",
    title: "El bosque oscuro",
    authors: ["Cixin Liu"],
    genres: ["Ciencia ficción"],
    priority: "high",
    acquisition: "borrowed",
    lastActivityAt: "2026-12-10T10:00:00.000Z",
  }),
  book({
    id: "necro",
    title: "Necronomicón",
    authors: ["H. P. Lovecraft"],
    status: "abandoned",
    acquisition: "wanted",
    lastActivityAt: "2024-03-01T10:00:00.000Z",
  }),
];

const ids = (list: LibraryBook[]) => list.map(({ id }) => id);
const filters = (changes: Partial<LibraryFilters>): LibraryFilters => ({
  ...defaultLibraryFilters,
  ...changes,
});

describe("toLibraryBook", () => {
  const row = {
    id: "b1",
    title: "Frankenstein",
    authors: ["Mary Shelley"],
    coverPath: null,
    seriesName: "Clásicos",
    seriesNumber: "2.0",
    acquisition: "bought" as const,
    priority: "low" as const,
    genres: ["Terror"],
    createdAt: new Date("2025-06-01T09:30:00Z"),
    lastActivityAt: new Date("2026-12-01T00:00:00Z"),
  };
  const now = new Date("2026-12-31T00:00:00Z");

  it("takes the rating and date of the last finished reading and every year it was read", () => {
    const result = toLibraryBook(
      row,
      [
        { startedOn: null, endedOn: "2023-05-02", outcome: "finished", rating: 5 },
        { startedOn: "2025-07-01", endedOn: "2025-08-14", outcome: "finished", rating: 3 },
        { startedOn: "2026-01-01", endedOn: "2026-02-01", outcome: "abandoned", rating: null },
      ],
      { now, abandonedAfterMonths: 6 },
    );
    expect(result).toMatchObject({
      addedAt: "2025-06-01T09:30:00.000Z",
      status: "abandoned",
      rating: 3,
      finishedOn: "2025-08-14",
      yearsRead: [2025, 2023],
      seriesNumber: "2",
      startedOn: null,
      lastActivityAt: "2026-12-01T00:00:00.000Z",
    });
  });

  it("keeps the open reading's start", () => {
    const result = toLibraryBook(
      row,
      [{ startedOn: "2026-12-02", endedOn: null, outcome: null, rating: null }],
      {
        now,
        abandonedAfterMonths: 6,
      },
    );
    expect(result).toMatchObject({
      status: "reading",
      startedOn: "2026-12-02",
      rating: null,
      yearsRead: [],
    });
  });
});

describe("listBooks", () => {
  it("leaves the books being read out of 'Todos': they are shown above", () => {
    expect(ids(listBooks(books, defaultLibraryFilters, collator))).toEqual([
      "bosque",
      "riada",
      "frank",
      "necro",
    ]);
    expect(ids(listBooks(books, filters({ status: "reading" }), collator))).toEqual(["cronica"]);
  });

  it("filters by status, acquisition, genre, author and year read", () => {
    expect(ids(listBooks(books, filters({ status: "finished" }), collator))).toEqual([
      "riada",
      "frank",
    ]);
    expect(
      ids(listBooks(books, filters({ acquisitions: ["library", "wanted"] }), collator)),
    ).toEqual(["frank", "necro"]);
    expect(ids(listBooks(books, filters({ genre: "Ciencia ficción" }), collator))).toEqual([
      "bosque",
      "frank",
    ]);
    expect(ids(listBooks(books, filters({ author: "Mary Shelley" }), collator))).toEqual(["frank"]);
    expect(ids(listBooks(books, filters({ year: 2023 }), collator))).toEqual(["frank"]);
  });

  it("searches title and authors ignoring case and accents", () => {
    expect(ids(listBooks(books, filters({ q: "cronica", status: "reading" }), collator))).toEqual([
      "cronica",
    ]);
    expect(ids(listBooks(books, filters({ q: "LOVECRAFT" }), collator))).toEqual(["necro"]);
    expect(ids(listBooks(books, filters({ q: "  black   water " }), collator))).toEqual(["riada"]);
    expect(ids(listBooks(books, filters({ q: "dune" }), collator))).toEqual([]);
    expect(ids(listBooks(books, filters({ q: "riada mcdowell" }), collator))).toEqual(["riada"]);
  });

  it("sorts by activity, title, author, rating and date finished", () => {
    const sorted = (sort: LibraryFilters["sort"]) =>
      ids(listBooks(books, filters({ sort }), collator));
    expect(sorted("title")).toEqual(["riada", "bosque", "frank", "necro"]);
    expect(sorted("author")).toEqual(["bosque", "necro", "frank", "riada"]);
    expect(sorted("rating")).toEqual(["riada", "frank", "bosque", "necro"]);
    expect(sorted("finished")).toEqual(["riada", "frank", "bosque", "necro"]);
  });
});

describe("statusCounts", () => {
  it("counts each status with the other filters applied", () => {
    expect(statusCounts(books, defaultLibraryFilters)).toEqual({
      all: 5,
      reading: 1,
      pending: 1,
      finished: 2,
      abandoned: 1,
    });
    expect(statusCounts(books, filters({ genre: "Terror", status: "pending" }))).toEqual({
      all: 2,
      reading: 0,
      pending: 0,
      finished: 2,
      abandoned: 0,
    });
  });
});

describe("filterOptions", () => {
  it("lists the genres, authors and years in the library, sorted", () => {
    expect(filterOptions(books, collator)).toEqual({
      genres: ["Ciencia ficción", "Terror"],
      authors: [
        "Cixin Liu",
        "Gabriel García Márquez",
        "H. P. Lovecraft",
        "Mary Shelley",
        "Michael McDowell",
      ],
      years: [2026, 2025, 2023],
    });
  });
});

describe("parseLibraryFilters / libraryFiltersToQuery", () => {
  it("reads the filters from the URL and writes back only what differs from the defaults", () => {
    const parsed = parseLibraryFilters(
      new URLSearchParams(
        "q=bosque&status=finished&acq=library,wanted,stolen&genre=Terror&author=Mary+Shelley&year=2025&sort=rating",
      ),
    );
    expect(parsed).toEqual({
      q: "bosque",
      status: "finished",
      acquisitions: ["library", "wanted"],
      genre: "Terror",
      author: "Mary Shelley",
      year: 2025,
      sort: "rating",
    });
    expect(parseLibraryFilters(new URLSearchParams(libraryFiltersToQuery(parsed)))).toEqual(parsed);
    expect(libraryFiltersToQuery(defaultLibraryFilters)).toBe("");
  });

  it("ignores values it does not know", () => {
    expect(parseLibraryFilters(new URLSearchParams("status=lost&sort=size&year=soon"))).toEqual(
      defaultLibraryFilters,
    );
  });
});
