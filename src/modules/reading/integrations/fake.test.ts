import { describe, expect, it } from "vitest";

import { bookCandidatesSchema } from "./book-provider";
import { FAKE_CATALOGUE, FakeBookProvider } from "./fake";
import { toIsbn13 } from "./query";

const provider = new FakeBookProvider();
const titles = async (text: string, locale: "es" | "en" = "es") =>
  (await provider.search({ query: { kind: "text", text }, locale })).map(({ title }) => title);

describe("FakeBookProvider", () => {
  it("holds valid candidates with real ISBN check digits", () => {
    expect(bookCandidatesSchema.safeParse(FAKE_CATALOGUE).success).toBe(true);
    for (const { isbn13 } of FAKE_CATALOGUE) {
      if (isbn13) expect(toIsbn13(isbn13)).toBe(isbn13);
    }
  });

  it("finds books by words of the title or the author, ignoring case and accents", async () => {
    expect(await titles("bosque OSCURO")).toEqual(["El bosque oscuro"]);
    expect(await titles("cronica muerte")).toEqual(["Crónica de una muerte anunciada"]);
    expect(await titles("mcdowell")).toEqual(["Blackwater I. La riada", "Blackwater II. El dique"]);
  });

  it("finds a book by ISBN", async () => {
    const results = await provider.search({
      query: { kind: "isbn", isbn13: "9788490697993" },
      locale: "es",
    });
    expect(results.map(({ title }) => title)).toEqual(["El bosque oscuro"]);
  });

  it("puts editions in the user's language first", async () => {
    expect(await titles("frankenstein", "es")).toEqual([
      "Frankenstein o el moderno Prometeo",
      "Frankenstein",
    ]);
    expect(await titles("frankenstein", "en")).toEqual([
      "Frankenstein",
      "Frankenstein o el moderno Prometeo",
    ]);
  });

  it("finds nothing for unknown books", async () => {
    expect(await titles("libro que no existe")).toEqual([]);
  });
});
