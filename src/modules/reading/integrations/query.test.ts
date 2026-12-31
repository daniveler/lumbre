import { describe, expect, it } from "vitest";

import { normaliseText, parseBookQuery, toIsbn13 } from "./query";

describe("toIsbn13", () => {
  it.each([
    ["9788466659444", "9788466659444"],
    ["978-84-666-5944-4", "9788466659444"],
    ["978 84 666 5944 4", "9788466659444"],
    // ISBN-10 → ISBN-13 (same book, 978 prefix and a new check digit).
    ["8466659447", "9788466659444"],
    ["84-666-5944-7", "9788466659444"],
    ["080442957X", "9780804429573"],
    ["080442957x", "9780804429573"],
  ])("reads %s as %s", (input, expected) => {
    expect(toIsbn13(input)).toBe(expected);
  });

  it.each([
    ["9788466659443", "wrong ISBN-13 check digit"],
    ["8466659448", "wrong ISBN-10 check digit"],
    ["978846665944", "12 digits"],
    ["El bosque oscuro", "not a number"],
    ["", "empty"],
  ])("refuses %s (%s)", (input) => {
    expect(toIsbn13(input)).toBeNull();
  });
});

describe("parseBookQuery", () => {
  it("detects an ISBN and searches it as such", () => {
    expect(parseBookQuery("  978-84-666-5944-4 ")).toEqual({
      kind: "isbn",
      isbn13: "9788466659444",
    });
  });

  it("treats anything else as text, tidied", () => {
    expect(parseBookQuery("  El   bosque\toscuro ")).toEqual({
      kind: "text",
      text: "El bosque oscuro",
    });
  });

  it("returns null when there is nothing to search", () => {
    expect(parseBookQuery("   ")).toBeNull();
    expect(parseBookQuery("a")).toBeNull();
  });

  it("keeps long queries within bounds", () => {
    const query = parseBookQuery("x".repeat(500));
    expect(query).toEqual({ kind: "text", text: "x".repeat(200) });
  });
});

describe("normaliseText", () => {
  it("lowercases, trims, collapses spaces and composes accents, for cache keys", () => {
    expect(normaliseText("  Cien  AÑOS de soledad ")).toBe("cien años de soledad");
    expect(normaliseText("Cien an\u0303os")).toBe(normaliseText("Cien años"));
  });
});
