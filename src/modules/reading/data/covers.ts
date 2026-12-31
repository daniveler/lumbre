import "server-only";

import { createSupabaseServerClient } from "@/core/auth/supabase-server";

import type { CoverType } from "../domain/covers";

const BUCKET = "reading-covers";

/**
 * Covers in the private `reading-covers` bucket. Always with the signed-in user's session, so Storage's own
 * policies (each user's folder only) back up the app's checks. See the migration `reading_covers_bucket`.
 */
export async function uploadCover(path: string, bytes: Uint8Array, type: CoverType): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (error) {
    throw error;
  }
}

/** Best effort: a cover left behind costs a few KB, never a broken page. */
export async function removeCover(path: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    console.error("Could not remove a book cover", error);
  }
}

/** The cover's bytes, or `null` when it does not exist or is not the user's. */
export async function readCover(path: string): Promise<Blob | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  return error ? null : data;
}
