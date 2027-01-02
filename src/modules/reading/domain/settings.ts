import { ABANDONED_AFTER_MONTHS_MAX, ABANDONED_AFTER_MONTHS_MIN } from "../db/constants";

/** "Considerar abandonado un libro tras … meses sin actividad" (T-054): whole months, 1 to 24; otherwise `null`. */
export function parseAbandonedAfterMonths(value: unknown): number | null {
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
  if (!/^\d+$/.test(text.trim())) {
    return null;
  }
  const months = Number(text);
  return months >= ABANDONED_AFTER_MONTHS_MIN && months <= ABANDONED_AFTER_MONTHS_MAX
    ? months
    : null;
}
