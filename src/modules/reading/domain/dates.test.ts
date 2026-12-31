import { describe, expect, it } from "vitest";

import { isIsoDate, todayIsoDate } from "./dates";

describe("todayIsoDate", () => {
  it("is the date in Madrid, not in UTC", () => {
    expect(todayIsoDate(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(todayIsoDate(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
  });
});

describe("isIsoDate", () => {
  it.each(["2026-12-31", "2024-02-29"])("accepts %s", (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each(["2026-02-30", "2025-02-29", "31/12/2026", "2026-1-1", ""])("refuses %s", (value) => {
    expect(isIsoDate(value)).toBe(false);
  });
});
