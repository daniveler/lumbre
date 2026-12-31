import { describe, expect, it } from "vitest";

import { parseFeaturedApp, parsePreviewInterval, themeSchema } from "./settings-form";

function form(value: string) {
  const data = new FormData();
  data.set("previewIntervalS", value);
  return data;
}

describe("parsePreviewInterval", () => {
  it.each([
    ["3", 3],
    ["8", 8],
    [" 60 ", 60],
  ])("accepts %j seconds", (raw, expected) => {
    expect(parsePreviewInterval(form(raw))).toEqual({ ok: true, value: expected });
  });

  it.each(["2", "61", "7.5", "", "abc", "1e9"])("rejects %j and keeps what was typed", (raw) => {
    expect(parsePreviewInterval(form(raw))).toEqual({
      ok: false,
      state: { value: raw.trim(), error: "outOfRange", saved: false },
    });
  });
});

describe("themeSchema", () => {
  it("accepts the three themes only", () => {
    for (const theme of ["system", "light", "dark"]) {
      expect(themeSchema.safeParse(theme).success).toBe(true);
    }
    expect(themeSchema.safeParse("amber").success).toBe(false);
  });
});

describe("parseFeaturedApp", () => {
  const installed = ["reading", "expenses"];

  it("accepts the switch and an installed app, or no app", () => {
    expect(
      parseFeaturedApp(installed, { featureLastOpened: false, featuredModuleId: "expenses" }),
    ).toEqual({
      featureLastOpened: false,
      featuredModuleId: "expenses",
    });
    expect(
      parseFeaturedApp(installed, { featureLastOpened: true, featuredModuleId: null }),
    ).toEqual({
      featureLastOpened: true,
      featuredModuleId: null,
    });
  });

  it.each([
    ["an app that is not installed", { featureLastOpened: true, featuredModuleId: "chess" }],
    ["a switch that is not a boolean", { featureLastOpened: "yes", featuredModuleId: null }],
    ["missing fields", { featuredModuleId: "reading" }],
    ["not an object", "reading"],
  ])("refuses %s", (_, input) => {
    expect(parseFeaturedApp(installed, input)).toBeNull();
  });
});
