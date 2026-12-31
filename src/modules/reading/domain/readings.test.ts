import { describe, expect, it } from "vitest";

import { daysTaken } from "./readings";

describe("daysTaken", () => {
  it("counts both the first and the last day", () => {
    expect(daysTaken("2019-03-03", "2019-03-08")).toBe(6);
    expect(daysTaken("2026-10-01", "2026-10-01")).toBe(1);
  });

  it("is not thrown off by daylight saving changes", () => {
    expect(daysTaken("2026-03-28", "2026-03-30")).toBe(3);
    expect(daysTaken("2026-10-24", "2026-10-26")).toBe(3);
  });

  it("is unknown without both dates", () => {
    expect(daysTaken(null, "2026-10-01")).toBeNull();
    expect(daysTaken("2026-10-01", null)).toBeNull();
  });
});
