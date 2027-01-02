import { describe, expect, it } from "vitest";

import { parseBookDetailsForm, parseNotes, parseQuoteForm, parseSeriesForm } from "./book-forms";

const TODAY = "2026-12-31";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
}

const details = {
  title: "Frankenstein",
  subtitle: "o el moderno Prometeo",
  authors: "Mary Shelley",
  seriesName: "",
  seriesNumber: "",
  pageCount: "320",
  publishedYear: "1818",
  publisher: "Alianza",
  isbn13: "978-84-9069-799-3",
  genres: "Terror, novela gótica, terror",
  acquisition: "library",
  priority: "low",
  synopsis: "  Un científico\n\ncrea vida.  ",
};

describe("parseBookDetailsForm", () => {
  it("reads every editable detail, tidied", () => {
    expect(parseBookDetailsForm(form(details), TODAY)).toEqual({
      ok: true,
      value: {
        title: "Frankenstein",
        subtitle: "o el moderno Prometeo",
        authors: ["Mary Shelley"],
        seriesName: null,
        seriesNumber: null,
        pageCount: 320,
        publishedYear: 1818,
        publisher: "Alianza",
        isbn13: "9788490697993",
        genres: ["Terror", "novela gótica"],
        acquisition: "library",
        priority: "low",
        synopsis: "Un científico\n\ncrea vida.",
      },
    });
  });

  it("empties optional details left blank", () => {
    const result = parseBookDetailsForm(
      form({ title: "X", authors: "Y", acquisition: "bought", priority: "medium" }),
      TODAY,
    );
    expect(result).toMatchObject({
      ok: true,
      value: { subtitle: null, pageCount: null, isbn13: null, genres: [], synopsis: null },
    });
  });

  it("says what to fix", () => {
    expect(
      parseBookDetailsForm(
        form({
          ...details,
          title: "",
          isbn13: "1234567890123",
          seriesNumber: "2",
          pageCount: "-1",
        }),
        TODAY,
      ),
    ).toEqual({
      ok: false,
      errors: {
        title: "required",
        isbn13: "invalid",
        seriesName: "required",
        pageCount: "invalid",
      },
    });
    expect(
      parseBookDetailsForm(
        form({ ...details, genres: Array.from({ length: 25 }, (_, i) => `g${i}`).join(",") }),
        TODAY,
      ),
    ).toEqual({
      ok: false,
      errors: { genres: "invalid" },
    });
  });
});

describe("parseSeriesForm", () => {
  it("reads the series and number; both blank means no series", () => {
    expect(parseSeriesForm(form({ seriesName: " Blackwater ", seriesNumber: "2,5" }))).toEqual({
      ok: true,
      value: { seriesName: "Blackwater", seriesNumber: "2.5" },
    });
    expect(parseSeriesForm(form({ seriesName: "", seriesNumber: "" }))).toEqual({
      ok: true,
      value: { seriesName: null, seriesNumber: null },
    });
  });

  it("needs a name for a number, and a valid number", () => {
    expect(parseSeriesForm(form({ seriesName: "", seriesNumber: "2" }))).toEqual({
      ok: false,
      errors: { seriesName: "required" },
    });
    expect(parseSeriesForm(form({ seriesName: "Dune", seriesNumber: "dos" }))).toEqual({
      ok: false,
      errors: { seriesNumber: "invalid" },
    });
  });
});

describe("parseQuoteForm", () => {
  it("reads the quote and its optional page, keeping line breaks", () => {
    expect(
      parseQuoteForm(form({ text: "  Nunca hubo\nuna muerte más anunciada. ", page: "63" })),
    ).toEqual({
      ok: true,
      value: { text: "Nunca hubo\nuna muerte más anunciada.", page: 63 },
    });
    expect(parseQuoteForm(form({ text: "Sin página", page: "" }))).toEqual({
      ok: true,
      value: { text: "Sin página", page: null },
    });
  });

  it("requires the text and a valid page", () => {
    expect(parseQuoteForm(form({ text: " ", page: "0" }))).toEqual({
      ok: false,
      errors: { text: "required", page: "invalid" },
    });
    expect(parseQuoteForm(form({ text: "x".repeat(5001) }))).toEqual({
      ok: false,
      errors: { text: "tooLong" },
    });
  });
});

describe("parseNotes", () => {
  it("keeps the Markdown as written, trimmed; empty means no notes", () => {
    expect(parseNotes("  # Personajes\n\n- Santiago Nasar  \n")).toEqual({
      ok: true,
      value: "# Personajes\n\n- Santiago Nasar",
    });
    expect(parseNotes("   ")).toEqual({ ok: true, value: null });
  });

  it("refuses what is not text or is too long", () => {
    expect(parseNotes(42)).toEqual({ ok: false, error: "invalid" });
    expect(parseNotes("x".repeat(100_001))).toEqual({ ok: false, error: "tooLong" });
  });
});
