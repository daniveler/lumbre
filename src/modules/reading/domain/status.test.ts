import { describe, expect, it } from "vitest";

import { abandonedBefore, deriveStatus, type ReadingRecord } from "./status";

const now = new Date("2026-12-31T12:00:00Z");
const options = { now, abandonedAfterMonths: 6 };
const recent = new Date("2026-12-01T10:00:00Z");
const old = new Date("2026-05-01T10:00:00Z");

const open = (startedOn = "2026-11-01"): ReadingRecord => ({
  startedOn,
  endedOn: null,
  outcome: null,
});
const finished = (endedOn: string): ReadingRecord => ({
  startedOn: null,
  endedOn,
  outcome: "finished",
});
const abandoned = (endedOn: string): ReadingRecord => ({
  startedOn: null,
  endedOn,
  outcome: "abandoned",
});

describe("deriveStatus", () => {
  it("is pending without readings", () => {
    expect(deriveStatus([], recent, options)).toBe("pending");
    expect(deriveStatus([], old, options)).toBe("pending");
  });

  it("is reading with an open reading and recent activity", () => {
    expect(deriveStatus([open()], recent, options)).toBe("reading");
  });

  it("is abandoned with an open reading and no activity for longer than the threshold", () => {
    expect(deriveStatus([open("2026-01-10")], old, options)).toBe("abandoned");
    expect(deriveStatus([open("2026-01-10")], old, { now, abandonedAfterMonths: 12 })).toBe(
      "reading",
    );
  });

  it("follows the last reading that ended", () => {
    expect(deriveStatus([finished("2025-03-01")], old, options)).toBe("finished");
    expect(deriveStatus([abandoned("2025-03-01")], recent, options)).toBe("abandoned");
    expect(deriveStatus([finished("2024-01-01"), abandoned("2025-03-01")], recent, options)).toBe(
      "abandoned",
    );
    expect(deriveStatus([abandoned("2024-01-01"), finished("2025-03-01")], recent, options)).toBe(
      "finished",
    );
  });

  it("shows a re-read in progress as reading", () => {
    expect(deriveStatus([finished("2025-03-01"), open()], recent, options)).toBe("reading");
  });

  it("never lets a finished book go abandoned for lack of activity", () => {
    expect(deriveStatus([finished("2020-01-01")], new Date("2020-01-01T00:00:00Z"), options)).toBe(
      "finished",
    );
  });
});

describe("abandonedBefore", () => {
  it("goes back whole calendar months", () => {
    expect(abandonedBefore(now, 6).toISOString()).toBe("2026-06-30T12:00:00.000Z");
    expect(abandonedBefore(new Date("2026-08-31T00:00:00Z"), 6).toISOString()).toBe(
      "2026-02-28T00:00:00.000Z",
    );
    expect(abandonedBefore(new Date("2027-01-15T00:00:00Z"), 24).toISOString()).toBe(
      "2025-01-15T00:00:00.000Z",
    );
  });

  it("counts exactly the threshold as still reading", () => {
    const threshold = abandonedBefore(now, 6);
    expect(deriveStatus([open()], threshold, options)).toBe("reading");
    expect(deriveStatus([open()], new Date(threshold.getTime() - 1), options)).toBe("abandoned");
  });
});
