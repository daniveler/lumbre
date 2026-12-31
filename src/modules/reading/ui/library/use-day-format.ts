import { type DateTimeFormatOptions, useFormatter } from "next-intl";

/** Formats a calendar date (`YYYY-MM-DD`) in the user's language, e.g. "28 nov 2026". */
export function useDayFormat() {
  const format = useFormatter();
  return (
    day: string,
    options: DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
  ) =>
    // Noon UTC: the same calendar day in any time zone near Europe.
    format.dateTime(new Date(`${day}T12:00:00Z`), options);
}
