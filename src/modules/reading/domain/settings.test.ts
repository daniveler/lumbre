import { describe, expect, it } from "vitest";

import { parseAbandonedAfterMonths } from "./settings";

describe("parseAbandonedAfterMonths", () => {
  it("takes a whole number of months from 1 to 24", () => {
    expect(parseAbandonedAfterMonths("1")).toBe(1);
    expect(parseAbandonedAfterMonths("6")).toBe(6);
    expect(parseAbandonedAfterMonths(24)).toBe(24);
  });

  it("refuses anything else", () => {
    for (const value of ["0", "25", "3.5", "", " ", "seis", null, undefined, -1, Number.NaN]) {
      expect(parseAbandonedAfterMonths(value)).toBeNull();
    }
  });
});
