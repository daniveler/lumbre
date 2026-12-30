// Plain types and constants for the Settings Client Components (no Zod in the browser bundle).

export { PREVIEW_INTERVAL_MAX_S, PREVIEW_INTERVAL_MIN_S } from "@/core/db/constants";

export type PreviewIntervalState = {
  /** What the user typed, kept on error. */
  value: string;
  error: "outOfRange" | "unexpected" | null;
  saved: boolean;
};

/** Result of saving a preference that applies at once (theme, language, apps). */
export type SaveResult = { ok: true } | { ok: false; error: "invalid" | "unexpected" };
