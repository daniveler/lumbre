import { BookOpenIcon } from "lucide-react";
import { describe, expect, it } from "vitest";

import {
  assertValidModules,
  orderUserModules,
  resolveUserModules,
  toUserModuleSettings,
} from "./registry-rules";
import type { ModuleDefinition } from "./types";

function definition(id: string, overrides: Partial<ModuleDefinition> = {}): ModuleDefinition {
  return {
    id,
    icon: BookOpenIcon,
    basePath: `/apps/${id}`,
    requiresMfa: false,
    messages: { es: async () => ({ default: {} }), en: async () => ({ default: {} }) },
    ...overrides,
  };
}

describe("assertValidModules", () => {
  it("accepts well-formed, unique modules", () => {
    const modules = [definition("reading"), definition("expenses")];
    expect(assertValidModules(modules)).toBe(modules);
  });

  it("rejects ids that cannot be a folder, a URL segment and a message namespace", () => {
    for (const id of ["Reading", "reading_app", "1reading", "", "auth.login"]) {
      expect(() => assertValidModules([definition(id, { basePath: `/apps/${id}` })])).toThrow();
    }
  });

  it("rejects duplicated ids", () => {
    expect(() => assertValidModules([definition("reading"), definition("reading")])).toThrow(
      /registered twice/,
    );
  });

  it("requires the base path to match the id", () => {
    expect(() => assertValidModules([definition("reading", { basePath: "/apps/books" })])).toThrow(
      /\/apps\/reading/,
    );
  });

  it("keeps an app's settings page inside the app", () => {
    expect(
      assertValidModules([definition("reading", { settingsPath: "/apps/reading/settings" })]),
    ).toHaveLength(1);
    expect(() =>
      assertValidModules([definition("reading", { settingsPath: "/apps/expenses/settings" })]),
    ).toThrow(/settings under \/apps\/reading/);
  });
});

describe("resolveUserModules", () => {
  const reading = definition("reading");
  const expenses = definition("expenses");
  const investments = definition("investments");
  const installed = [reading, expenses, investments];
  const ids = (modules: ModuleDefinition[]) => modules.map((m) => m.id);

  it("shows every installed module, in registry order, to a user who configured nothing", () => {
    expect(ids(resolveUserModules(installed, []))).toEqual(["reading", "expenses", "investments"]);
  });

  it("follows the user's order and hides the modules they disabled", () => {
    const settings = [
      { moduleId: "reading", enabled: true, position: 2 },
      { moduleId: "expenses", enabled: false, position: 0 },
      { moduleId: "investments", enabled: true, position: 1 },
    ];
    expect(ids(resolveUserModules(installed, settings))).toEqual(["investments", "reading"]);
  });

  it("puts modules installed after the user's last change at the end, enabled", () => {
    const settings = [{ moduleId: "expenses", enabled: true, position: 0 }];
    expect(ids(resolveUserModules(installed, settings))).toEqual([
      "expenses",
      "reading",
      "investments",
    ]);
  });

  it("breaks position ties by registry order", () => {
    const settings = [
      { moduleId: "investments", enabled: true, position: 0 },
      { moduleId: "reading", enabled: true, position: 0 },
    ];
    expect(ids(resolveUserModules(installed, settings))).toEqual([
      "reading",
      "investments",
      "expenses",
    ]);
  });

  it("ignores settings of modules that are no longer installed", () => {
    const settings = [{ moduleId: "old-app", enabled: true, position: 0 }];
    expect(ids(resolveUserModules([reading], settings))).toEqual(["reading"]);
  });
});

describe("orderUserModules", () => {
  it("keeps disabled modules, in the user's order, for the Settings list", () => {
    const [reading, expenses] = [definition("reading"), definition("expenses")];
    expect(
      orderUserModules(
        [reading, expenses],
        [
          { moduleId: "reading", enabled: false, position: 1 },
          { moduleId: "expenses", enabled: true, position: 0 },
        ],
      ),
    ).toEqual([
      { definition: expenses, enabled: true },
      { definition: reading, enabled: false },
    ]);
  });
});

describe("toUserModuleSettings", () => {
  const installed = ["reading", "expenses"];

  it("numbers the user's order and keeps each choice", () => {
    expect(
      toUserModuleSettings(installed, [
        { moduleId: "expenses", enabled: true },
        { moduleId: "reading", enabled: false },
      ]),
    ).toEqual([
      { moduleId: "expenses", enabled: true, position: 0 },
      { moduleId: "reading", enabled: false, position: 1 },
    ]);
  });

  it.each([
    ["not a list", { moduleId: "reading", enabled: true }],
    ["a missing module", [{ moduleId: "reading", enabled: true }]],
    [
      "a repeated module",
      [
        { moduleId: "reading", enabled: true },
        { moduleId: "reading", enabled: false },
      ],
    ],
    [
      "an unknown module",
      [
        { moduleId: "reading", enabled: true },
        { moduleId: "admin", enabled: true },
      ],
    ],
    [
      "a non-boolean flag",
      [
        { moduleId: "reading", enabled: "yes" },
        { moduleId: "expenses", enabled: true },
      ],
    ],
    ["null entries", [null, null]],
  ])("rejects %s", (_, choices) => {
    expect(toUserModuleSettings(installed, choices)).toBeNull();
  });
});
