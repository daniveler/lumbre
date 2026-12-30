import { describe, expect, it } from "vitest";

import { locales } from "@/core/i18n/locale";
import { messageKeys } from "@/core/i18n/message-keys";
import coreMessages from "@/core/i18n/messages/es.json";

import { installedModules } from "./modules";

describe.each(installedModules.map((definition) => [definition.id, definition] as const))(
  "module %s",
  (id, definition) => {
    it("does not take a namespace that core messages use", () => {
      expect(Object.keys(coreMessages)).not.toContain(id);
    });

    it("has a catalog per locale with the same keys as Spanish, a name and no empty strings", async () => {
      const catalogs = Object.fromEntries(
        await Promise.all(
          locales.map(async (locale) => [locale, (await definition.messages[locale]()).default]),
        ),
      );
      const spanishKeys = messageKeys(catalogs.es);
      expect(spanishKeys).toContain("name");
      for (const locale of locales) {
        const catalog = catalogs[locale];
        expect(messageKeys(catalog)).toEqual(spanishKeys);
        for (const key of spanishKeys) {
          const value = key
            .split(".")
            .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], catalog);
          expect(typeof value === "string" && value.trim() !== "", `${locale}: ${key}`).toBe(true);
        }
      }
    });
  },
);
