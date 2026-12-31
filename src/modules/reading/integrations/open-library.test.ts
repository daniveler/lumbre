import { describe, expect, it } from "vitest";

import { OpenLibraryProvider } from "./open-library";
import { fakeFetch } from "./test-helpers";

describe("OpenLibraryProvider", () => {
  it("asks for the fields it uses, in the user's language, identifying itself", async () => {
    const fetch = fakeFetch({ docs: [] });
    await new OpenLibraryProvider({ fetch }).search({
      query: { kind: "text", text: "bosque oscuro" },
      locale: "es",
    });
    const [input, options] = fetch.mock.calls[0]!;
    const url = new URL(String(input));
    expect(url.origin + url.pathname).toBe("https://openlibrary.org/search.json");
    expect(url.searchParams.get("q")).toBe("bosque oscuro");
    expect(url.searchParams.get("lang")).toBe("es");
    expect(url.searchParams.get("fields")).toContain("author_name");
    expect(new Headers(options?.headers).get("User-Agent")).toMatch(/^Lumbre\//);
  });

  it("searches an ISBN with the isbn: prefix", async () => {
    const fetch = fakeFetch({ docs: [] });
    await new OpenLibraryProvider({ fetch }).search({
      query: { kind: "isbn", isbn13: "9788466659444" },
      locale: "en",
    });
    expect(new URL(String(fetch.mock.calls[0]![0])).searchParams.get("q")).toBe(
      "isbn:9788466659444",
    );
  });

  it("maps a work to a candidate", async () => {
    const fetch = fakeFetch({
      docs: [
        {
          key: "/works/OL17267881W",
          title: "The Dark Forest",
          author_name: ["Liu Cixin", "Cixin Liu"],
          isbn: ["0765386690", "9780765386694", "9788466659444", "bad"],
          number_of_pages_median: 512,
          first_publish_year: 2008,
          language: ["eng", "spa", "chi"],
          publisher: ["Tor", "Nova"],
          subject: [
            "Science fiction",
            "Aliens",
            "Science Fiction",
            "China",
            "Fiction",
            "Space",
            "Ethics",
          ],
          cover_i: 8271449,
        },
      ],
    });
    const [work] = await new OpenLibraryProvider({ fetch }).search({
      query: { kind: "text", text: "dark forest" },
      locale: "es",
    });
    expect(work).toEqual({
      source: "open_library",
      externalId: "OL17267881W",
      title: "The Dark Forest",
      subtitle: null,
      authors: ["Liu Cixin", "Cixin Liu"],
      // A Spanish edition's ISBN when there is one.
      isbn13: "9788466659444",
      pageCount: 512,
      publishedYear: 2008,
      language: "es",
      publisher: "Tor",
      genres: ["Science fiction", "Aliens", "China", "Fiction", "Space"],
      synopsis: null,
      coverUrl: "https://covers.openlibrary.org/b/id/8271449-L.jpg",
    });
  });

  it("picks an ISBN of an edition likely in the user's language", async () => {
    const body = {
      docs: [
        { key: "/works/OL1W", title: "The Dark Forest", isbn: ["9788466659444", "9780765386694"] },
      ],
    };
    const isbnFor = async (locale: "es" | "en") => {
      const provider = new OpenLibraryProvider({ fetch: fakeFetch(body) });
      const [work] = await provider.search({ query: { kind: "text", text: "dark" }, locale });
      return work!.isbn13;
    };
    expect(await isbnFor("es")).toBe("9788466659444");
    expect(await isbnFor("en")).toBe("9780765386694");
  });

  it("leaves unknown data empty", async () => {
    const fetch = fakeFetch({
      docs: [{ key: "/works/OL1W", title: "Sin datos", language: ["chi"] }, { key: "/works/OL2W" }],
    });
    const results = await new OpenLibraryProvider({ fetch }).search({
      query: { kind: "text", text: "sin datos" },
      locale: "en",
    });
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      language: null,
      isbn13: null,
      pageCount: null,
      coverUrl: null,
      genres: [],
    });
  });

  it("fails on HTTP errors", async () => {
    const provider = new OpenLibraryProvider({ fetch: fakeFetch({}, { status: 503 }) });
    await expect(
      provider.search({ query: { kind: "text", text: "xy" }, locale: "es" }),
    ).rejects.toThrow("HTTP 503");
  });
});
