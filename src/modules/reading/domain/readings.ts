const DAY_MS = 86_400_000;

/** Days a reading took, counting the first and the last day ("del 3 al 8 de marzo" = 6 días). */
export function daysTaken(startedOn: string | null, endedOn: string | null): number | null {
  if (!startedOn || !endedOn) {
    return null;
  }
  const start = Date.parse(`${startedOn}T00:00:00Z`);
  const end = Date.parse(`${endedOn}T00:00:00Z`);
  return Math.round((end - start) / DAY_MS) + 1;
}
