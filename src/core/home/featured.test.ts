import { describe, expect, it } from "vitest";

import { pickFeaturedId, splitFeatured } from "./featured";

const apps = [{ id: "reading" }, { id: "expenses" }, { id: "investments" }];

describe("splitFeatured", () => {
  it("features the requested app and keeps the others in the user's order", () => {
    expect(splitFeatured(apps, "expenses")).toEqual({
      featured: { id: "expenses" },
      others: [{ id: "reading" }, { id: "investments" }],
    });
  });

  it("falls back to the first app when none is requested or it is not enabled", () => {
    const expected = {
      featured: { id: "reading" },
      others: [{ id: "expenses" }, { id: "investments" }],
    };
    expect(splitFeatured(apps, null)).toEqual(expected);
    expect(splitFeatured(apps, "gone")).toEqual(expected);
  });

  it("has nothing to feature without apps", () => {
    expect(splitFeatured([], "reading")).toEqual({ featured: null, others: [] });
  });
});

describe("pickFeaturedId", () => {
  const enabled = ["reading", "expenses", "investments"];
  const settings = {
    featureLastOpened: true,
    lastOpenedModuleId: "expenses",
    featuredModuleId: "investments",
  };

  it("features the last app opened when the switch is on", () => {
    expect(pickFeaturedId(settings, enabled)).toBe("expenses");
  });

  it("uses the selected app when the switch is off", () => {
    expect(pickFeaturedId({ ...settings, featureLastOpened: false }, enabled)).toBe("investments");
  });

  it("uses the selected app when no app has been opened yet, or the last one is disabled", () => {
    expect(pickFeaturedId({ ...settings, lastOpenedModuleId: null }, enabled)).toBe("investments");
    expect(pickFeaturedId(settings, ["reading", "investments"])).toBe("investments");
  });

  it("leaves the choice to the user's order when neither is usable", () => {
    expect(
      pickFeaturedId(
        { featureLastOpened: true, lastOpenedModuleId: null, featuredModuleId: null },
        enabled,
      ),
    ).toBeNull();
    expect(pickFeaturedId({ ...settings, featureLastOpened: false }, ["reading"])).toBeNull();
  });
});
