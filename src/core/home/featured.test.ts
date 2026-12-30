import { describe, expect, it } from "vitest";

import { splitFeatured } from "./featured";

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
