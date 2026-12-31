import "server-only";

import { COVER_MAX_BYTES, type CoverType, sniffCoverType } from "../domain/covers";

export type CoverUploadError = "coverType" | "coverSize";

/** The cover file a form sent (`cover`), checked by its bytes, never by its declared type. */
export async function uploadedCover(
  data: FormData,
): Promise<{ cover: { bytes: Uint8Array; type: CoverType } | null; error?: CoverUploadError }> {
  const file = data.get("cover");
  if (!(file instanceof File) || file.size === 0) {
    return { cover: null };
  }
  if (file.size > COVER_MAX_BYTES) {
    return { cover: null, error: "coverSize" };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffCoverType(bytes);
  return type ? { cover: { bytes, type } } : { cover: null, error: "coverType" };
}
