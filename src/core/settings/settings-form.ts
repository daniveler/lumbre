import { z } from "zod";

import { PREVIEW_INTERVAL_MAX_S, PREVIEW_INTERVAL_MIN_S, themes } from "@/core/db/constants";
import { locales } from "@/core/i18n/locale";

import type { PreviewIntervalState } from "./form-state";

export const themeSchema = z.enum(themes);
export const localeSchema = z.enum(locales);

const previewIntervalSchema = z.coerce
  .number()
  .int()
  .min(PREVIEW_INTERVAL_MIN_S)
  .max(PREVIEW_INTERVAL_MAX_S);

/** Seconds between home preview slides, from the Settings form. */
export function parsePreviewInterval(
  formData: FormData,
): { ok: true; value: number } | { ok: false; state: PreviewIntervalState } {
  const raw = String(formData.get("previewIntervalS") ?? "").trim();
  const result = previewIntervalSchema.safeParse(raw === "" ? Number.NaN : raw);
  if (!result.success) {
    return { ok: false, state: { value: raw, error: "outOfRange", saved: false } };
  }
  return { ok: true, value: result.data };
}
