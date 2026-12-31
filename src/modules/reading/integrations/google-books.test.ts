import { describe, expect, it } from "vitest";

import { BookProviderError } from "./book-provider";
import { GoogleBooksProvider } from "./google-books";
import { fakeFetch } from "./test-helpers";

const volume = (id: string, volumeInfo: Record<string, unknown>) => ({ id, volumeInfo });

function search(body: unknown, text = "bosque oscuro", locale: "es" | "en" = "es") {
  const fetch = fakeFetch(body);
  const provider = new GoogleBooksProvider({ apiKey: "test-key", fetch });
  const result = provider.search({ query: { kind: "text", text }, locale });
  return { fetch, result };
}

describe("GoogleBooksProvider", () => {
  it("asks for books matching the text, with the key", async () => {
    const { fetch, result } = search({ items: [] });
    await result;
    const url = new URL(String(fetch.mock.calls[0]![0]));
    expect(url.origin + url.pathname).toBe("https://www.googleapis.com/books/v1/volumes");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "bosque oscuro",
      printType: "books",
      maxResults: "20",
      key: "test-key",
    });
    expect(fetch.mock.calls[0]![1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("searches an ISBN with the isbn: prefix", async () => {
    const fetch = fakeFetch({});
    await new GoogleBooksProvider({ apiKey: "k", fetch }).search({
      query: { kind: "isbn", isbn13: "9788466659444" },
      locale: "es",
    });
    expect(new URL(String(fetch.mock.calls[0]![0])).searchParams.get("q")).toBe(
      "isbn:9788466659444",
    );
  });

  it("maps a volume to a candidate, cleaning what Google sends", async () => {
    const { result } = search({
      items: [
        volume("vol-1", {
          title: " El bosque oscuro ",
          subtitle: "Trilogía de los Tres Cuerpos 2",
          authors: ["Cixin Liu", "Cixin Liu"],
          publisher: "Nova",
          publishedDate: "2017-09-20",
          description:
            "<p>La humanidad <b>sabe</b> que&nbsp;una flota&hellip;</p><p>Llegará.<br>Pronto.</p>",
          industryIdentifiers: [
            { type: "ISBN_10", identifier: "8466659447" },
            { type: "OTHER", identifier: "UOM:39015" },
          ],
          pageCount: 709,
          categories: ["Fiction / Science Fiction / General"],
          imageLinks: {
            thumbnail:
              "http://books.google.com/books/content?id=vol-1&printsec=frontcover&img=1&zoom=1&edge=curl",
          },
          language: "es",
        }),
      ],
    });
    expect(await result).toEqual([
      {
        source: "google_books",
        externalId: "vol-1",
        title: "El bosque oscuro",
        subtitle: "Trilogía de los Tres Cuerpos 2",
        authors: ["Cixin Liu"],
        isbn13: "9788466659444",
        pageCount: 709,
        publishedYear: 2017,
        language: "es",
        publisher: "Nova",
        genres: ["Fiction", "Science Fiction"],
        synopsis: "La humanidad sabe que una flota…\n\nLlegará.\nPronto.",
        coverUrl:
          "https://books.google.com/books/content?id=vol-1&printsec=frontcover&img=1&zoom=1&fife=w300-h450",
      },
    ]);
  });

  it("treats 0 pages as unknown and skips volumes without a title", async () => {
    const { result } = search({
      items: [
        volume("a", { title: "Con 0 páginas", pageCount: 0 }),
        volume("b", { authors: ["Sin título"] }),
      ],
    });
    const [only, ...rest] = await result;
    expect(rest).toEqual([]);
    expect(only).toMatchObject({
      externalId: "a",
      pageCount: null,
      authors: [],
      isbn13: null,
      coverUrl: null,
    });
  });

  it("puts editions in the user's language first and drops repeated ISBNs", async () => {
    const isbn = [{ type: "ISBN_13", identifier: "9788466659444" }];
    const { result } = search(
      {
        items: [
          volume("en", { title: "The Dark Forest", language: "en" }),
          volume("es-1", { title: "El bosque oscuro", language: "es", industryIdentifiers: isbn }),
          volume("es-2", {
            title: "El bosque oscuro (otra)",
            language: "es",
            industryIdentifiers: isbn,
          }),
        ],
      },
      "dark forest",
      "es",
    );
    expect((await result).map(({ externalId }) => externalId)).toEqual(["es-1", "en"]);
  });

  it("answers no results when Google has none", async () => {
    expect(await search({ kind: "books#volumes", totalItems: 0 }).result).toEqual([]);
  });

  it("fails with a BookProviderError on HTTP errors and unexpected responses", async () => {
    const quota = new GoogleBooksProvider({ apiKey: "k", fetch: fakeFetch({}, { status: 429 }) });
    await expect(
      quota.search({ query: { kind: "text", text: "x y" }, locale: "es" }),
    ).rejects.toThrow(new BookProviderError("google_books", "HTTP 429"));
    await expect(search({ items: "nope" }).result).rejects.toThrow("unexpected response");
  });
});
