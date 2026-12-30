import "server-only";

import { headers } from "next/headers";

/**
 * Origin of the current request (`https://lumbre-coral.vercel.app`, a preview URL, `http://localhost:3100`…),
 * for URLs that must come back to this deployment. Supabase still only redirects to allow-listed URLs
 * (`site_url` + `additional_redirect_urls`), so a forged header cannot send users elsewhere.
 */
export async function requestOrigin(): Promise<string> {
  const headerList = await headers();
  const origin = headerList.get("origin");
  if (origin) {
    return origin;
  }
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost";
  const protocol = headerList.get("x-forwarded-proto") ?? "https";
  return `${protocol}://${host}`;
}
