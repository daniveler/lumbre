"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/core/auth/current-user";

import { saveAbandonedAfterMonths } from "../data/settings";
import { parseAbandonedAfterMonths } from "../domain/settings";
import { refreshReading } from "./refresh";

/**
 * Reading settings → "Considerar abandonado un libro tras … meses sin actividad". The status is derived on every
 * page that shows books, so the Reading pages and the home (its slides) are refreshed.
 */
export async function saveAbandonedThreshold(value: unknown): Promise<{ ok: boolean }> {
  const months = parseAbandonedAfterMonths(value);
  if (months === null) {
    return { ok: false };
  }
  const user = await getCurrentUser();
  await saveAbandonedAfterMonths(user.id, months);
  refreshReading();
  revalidatePath("/");
  return { ok: true };
}
