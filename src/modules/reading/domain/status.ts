import type { ReadingOutcome } from "../db/constants";

/** A book's status, derived from its readings and activity; never stored (docs/specs/reading.md, "Status"). */
export const bookStatuses = ["reading", "pending", "finished", "abandoned"] as const;
export type BookStatus = (typeof bookStatuses)[number];

export type ReadingRecord = {
  startedOn: string | null;
  endedOn: string | null;
  outcome: ReadingOutcome | null;
};

/** `now` minus whole calendar months (31 Aug − 6 months = 28 Feb), in UTC. */
export function abandonedBefore(now: Date, months: number): Date {
  const date = new Date(now);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}

/**
 * - **Pendiente**: no readings.
 * - **Leyendo**: an open reading, with activity within the threshold (a re-read in progress too).
 * - **Abandonado**: an open reading with no activity for longer than the threshold, or the last reading ended
 *   with "Abandonar".
 * - **Terminado**: the last reading ended as finished.
 */
export function deriveStatus(
  readings: readonly ReadingRecord[],
  lastActivityAt: Date,
  { now, abandonedAfterMonths }: { now: Date; abandonedAfterMonths: number },
): BookStatus {
  if (readings.length === 0) {
    return "pending";
  }
  if (readings.some(({ endedOn }) => endedOn === null)) {
    return lastActivityAt < abandonedBefore(now, abandonedAfterMonths) ? "abandoned" : "reading";
  }
  const last = [...readings].sort((a, b) => (b.endedOn ?? "").localeCompare(a.endedOn ?? ""))[0]!;
  return last.outcome === "abandoned" ? "abandoned" : "finished";
}
