import "server-only";

import { getSessionUser } from "@/core/auth/current-user";

import { coverPathOwner } from "../domain/covers";
import { readCover } from "./covers";

const notFound = () => new Response(null, { status: 404 });

/**
 * Serves a stored cover to its owner only (`/apps/reading/covers/<user>/<book>/<file>`). Paths are never reused
 * (a new cover gets a new name), so browsers may keep them for a year; `private` keeps shared caches out.
 */
export async function coverResponse(segments: string[]): Promise<Response> {
  const path = segments.join("/");
  const user = await getSessionUser();
  if (!user || coverPathOwner(path) !== user.id) {
    return notFound();
  }
  const cover = await readCover(path);
  if (!cover) {
    return notFound();
  }
  return new Response(cover, {
    headers: {
      "Content-Type": cover.type || "application/octet-stream",
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
