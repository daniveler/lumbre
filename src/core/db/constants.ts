// Values shared by the `core` schema and the UI. No dependencies, so Client Components can import them
// without pulling Drizzle into the browser bundle.

export const roles = ["admin", "user"] as const;
export type Role = (typeof roles)[number];

export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

/** Seconds between home preview slides (`core.profiles.preview_interval_s`, checked by a constraint). */
export const PREVIEW_INTERVAL_MIN_S = 3;
export const PREVIEW_INTERVAL_MAX_S = 60;
export const DEFAULT_PREVIEW_INTERVAL_S = 8;
