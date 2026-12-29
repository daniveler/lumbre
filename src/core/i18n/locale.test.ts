import { describe, expect, it } from "vitest";

import { defaultLocale, isLocale, languageName, resolveLocale } from "./locale";

describe("isLocale", () => {
  it.each(["es", "en"])("accepts %s", (value) => {
    expect(isLocale(value)).toBe(true);
  });

  it.each(["", "fr", "ES", "es-ES", undefined, null])("rejects %s", (value) => {
    expect(isLocale(value)).toBe(false);
  });
});

describe("resolveLocale", () => {
  it("defaults to Spanish", () => {
    expect(defaultLocale).toBe("es");
    expect(resolveLocale({})).toBe("es");
  });

  it("uses the cookie when it holds a supported locale", () => {
    expect(resolveLocale({ cookie: "en", acceptLanguage: "es-ES,es;q=0.9" })).toBe("en");
  });

  it("ignores an unsupported cookie and falls back to the browser languages", () => {
    expect(resolveLocale({ cookie: "fr", acceptLanguage: "en-GB,en;q=0.8" })).toBe("en");
  });

  it("picks the first supported browser language by quality", () => {
    expect(resolveLocale({ acceptLanguage: "fr-FR;q=0.9,en-US;q=0.7,es;q=0.8" })).toBe("es");
  });

  it("matches regional variants to their base language", () => {
    expect(resolveLocale({ acceptLanguage: "en-US" })).toBe("en");
  });

  it("falls back to Spanish when no browser language is supported", () => {
    expect(resolveLocale({ acceptLanguage: "fr,de;q=0.5" })).toBe("es");
  });

  it("ignores languages with zero quality and malformed entries", () => {
    expect(resolveLocale({ acceptLanguage: "en;q=0, ;q=x, *" })).toBe("es");
  });
});

describe("languageName", () => {
  it("names each language in that language, capitalised", () => {
    expect(languageName("es")).toBe("Español");
    expect(languageName("en")).toBe("English");
  });
});
