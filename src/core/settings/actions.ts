"use server";

import { getCurrentUser } from "@/core/auth/current-user";

import type { PreviewIntervalState, SaveResult } from "./form-state";
import { updateProfileSettings } from "./profile";
import { parsePreviewInterval, themeSchema } from "./settings-form";

/**
 * Saves the theme in the profile. The browser applies it at once (next-themes); the profile makes it follow
 * the user to other devices (`ThemeSync`).
 */
export async function saveTheme(theme: string): Promise<SaveResult> {
  const parsed = themeSchema.safeParse(theme);
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }
  const user = await getCurrentUser();
  try {
    await updateProfileSettings(user.id, { theme: parsed.data });
    return { ok: true };
  } catch (cause) {
    console.error("Could not save the theme", cause);
    return { ok: false, error: "unexpected" };
  }
}

/** Seconds between home preview slides (Settings form, `useActionState`). */
export async function savePreviewInterval(
  _previous: PreviewIntervalState,
  formData: FormData,
): Promise<PreviewIntervalState> {
  const parsed = parsePreviewInterval(formData);
  if (!parsed.ok) {
    return parsed.state;
  }
  const user = await getCurrentUser();
  try {
    await updateProfileSettings(user.id, { previewIntervalS: parsed.value });
    return { value: String(parsed.value), error: null, saved: true };
  } catch (cause) {
    console.error("Could not save the preview interval", cause);
    return { value: String(parsed.value), error: "unexpected", saved: false };
  }
}
