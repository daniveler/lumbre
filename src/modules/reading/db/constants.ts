// Values shared by the `reading` schema, the domain rules and the UI. No dependencies, so Client Components can
// import them without pulling Drizzle into the browser bundle. See docs/specs/reading.md.

/** Where a book comes from. `wanted` is "Lo quiero": not owned yet. */
export const acquisitions = ["bought", "borrowed", "library", "wanted"] as const;
export type Acquisition = (typeof acquisitions)[number];

export const priorities = ["high", "medium", "low"] as const;
export type Priority = (typeof priorities)[number];

/** Where a book's data came from when it was added. */
export const bookSources = ["google_books", "open_library", "manual"] as const;
export type BookSource = (typeof bookSources)[number];

/** How a reading ended. An open reading (still being read) has none. */
export const readingOutcomes = ["finished", "abandoned"] as const;
export type ReadingOutcome = (typeof readingOutcomes)[number];

export const RATING_MIN = 1;
export const RATING_MAX = 5;

/** Months without activity after which an open reading shows as abandoned (Reading setting, T-054). */
export const ABANDONED_AFTER_MONTHS_MIN = 1;
export const ABANDONED_AFTER_MONTHS_MAX = 24;
export const DEFAULT_ABANDONED_AFTER_MONTHS = 6;
