import { describe, expect, it } from "vitest";

import { parseReadingForm } from "./reading-forms";

const TODAY = "2026-12-31";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
}

describe("parseReadingForm", () => {
  it("starts a reading on a past or present day", () => {
    expect(parseReadingForm(form({ startedOn: "2026-12-02" }), TODAY, "start")).toEqual({
      ok: true,
      value: { startedOn: "2026-12-02", endedOn: null, rating: null, review: null },
    });
    expect(parseReadingForm(form({ startedOn: "" }), TODAY, "start")).toEqual({
      ok: false,
      errors: { startedOn: "required" },
    });
    expect(parseReadingForm(form({ startedOn: "2027-01-01" }), TODAY, "start")).toEqual({
      ok: false,
      errors: { startedOn: "future" },
    });
  });

  it("finishes the open reading: end date, optional stars and review", () => {
    expect(
      parseReadingForm(
        form({ endedOn: "2026-12-30", rating: "4", review: "  Corta e **intensa**.\n " }),
        TODAY,
        "finish",
        { startedOn: "2026-12-02" },
      ),
    ).toEqual({
      ok: true,
      value: {
        startedOn: "2026-12-02",
        endedOn: "2026-12-30",
        rating: 4,
        review: "Corta e **intensa**.",
      },
    });
    expect(
      parseReadingForm(form({ endedOn: "2026-12-01", rating: "6" }), TODAY, "finish", {
        startedOn: "2026-12-02",
      }),
    ).toEqual({ ok: false, errors: { endedOn: "beforeStart", rating: "invalid" } });
  });

  it("abandons the open reading: end date and review, never stars", () => {
    const open = { startedOn: "2026-10-01", outcome: null };
    expect(
      parseReadingForm(
        form({ endedOn: "2026-12-20", rating: "2", review: "No me enganchó." }),
        TODAY,
        "abandon",
        open,
      ),
    ).toEqual({
      ok: true,
      value: {
        startedOn: "2026-10-01",
        endedOn: "2026-12-20",
        rating: null,
        review: "No me enganchó.",
      },
    });
    expect(parseReadingForm(form({ endedOn: "" }), TODAY, "abandon", open)).toEqual({
      ok: false,
      errors: { endedOn: "required" },
    });
    expect(parseReadingForm(form({ endedOn: "2026-09-30" }), TODAY, "abandon", open)).toEqual({
      ok: false,
      errors: { endedOn: "beforeStart" },
    });
  });

  it("adds a past reading: the start may be unknown, the end may not", () => {
    expect(parseReadingForm(form({ endedOn: "2019-03-08" }), TODAY, "past")).toEqual({
      ok: true,
      value: { startedOn: null, endedOn: "2019-03-08", rating: null, review: null },
    });
    expect(parseReadingForm(form({ startedOn: "2019-03-03" }), TODAY, "past")).toEqual({
      ok: false,
      errors: { endedOn: "required" },
    });
  });

  it("edits an open reading: only its start and review", () => {
    expect(
      parseReadingForm(
        form({ startedOn: "2026-11-30", endedOn: "2026-12-01", rating: "5" }),
        TODAY,
        "editOpen",
      ),
    ).toEqual({
      ok: true,
      value: { startedOn: "2026-11-30", endedOn: null, rating: null, review: null },
    });
  });

  it("edits an ended reading; an abandoned one takes no stars", () => {
    expect(
      parseReadingForm(
        form({ startedOn: "2019-03-03", endedOn: "2019-03-09", rating: "5" }),
        TODAY,
        "editEnded",
        {
          outcome: "finished",
        },
      ),
    ).toMatchObject({ ok: true, value: { endedOn: "2019-03-09", rating: 5 } });
    expect(
      parseReadingForm(form({ endedOn: "2019-03-09", rating: "5" }), TODAY, "editEnded", {
        outcome: "abandoned",
      }),
    ).toMatchObject({ ok: true, value: { rating: null } });
  });

  it("limits the review", () => {
    expect(
      parseReadingForm(form({ endedOn: "2019-03-08", review: "x".repeat(20_001) }), TODAY, "past"),
    ).toEqual({
      ok: false,
      errors: { review: "tooLong" },
    });
  });
});
