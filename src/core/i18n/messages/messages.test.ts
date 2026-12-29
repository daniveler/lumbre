import { describe, expect, it } from "vitest";

import { locales } from "../locale";
import { messageKeys } from "../message-keys";
import en from "./en.json";
import es from "./es.json";

const catalogs = { es, en };

describe("core messages", () => {
  it("has a catalog for every supported locale", () => {
    expect(Object.keys(catalogs).sort()).toEqual([...locales].sort());
  });

  it.each(locales.filter((locale) => locale !== "es"))(
    "%s has exactly the same keys as Spanish",
    (locale) => {
      expect(messageKeys(catalogs[locale])).toEqual(messageKeys(es));
    },
  );

  it("has no empty strings", () => {
    for (const catalog of Object.values(catalogs)) {
      const empty = messageKeys(catalog).filter((key) => {
        const value = key
          .split(".")
          .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], catalog);
        return typeof value !== "string" || value.trim() === "";
      });
      expect(empty).toEqual([]);
    }
  });
});
