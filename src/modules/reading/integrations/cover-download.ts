import { COVER_MAX_BYTES, type CoverType, sniffCoverType } from "../domain/covers";

/**
 * Hosts provider covers are served from. The server only fetches from these (and only over HTTPS), so a
 * tampered cover URL in the add-book form cannot make it request anything else (SSRF).
 */
const EXACT_HOSTS = new Set([
  "books.google.com",
  "books.googleusercontent.com",
  "covers.openlibrary.org",
  "archive.org",
]);
/** Open Library covers redirect to archive.org mirrors such as ia800703.us.archive.org. */
const HOST_SUFFIXES = [".archive.org"];
const MAX_REDIRECTS = 3;

function allowedUrl(raw: string, base?: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw, base);
  } catch {
    return null;
  }
  const knownHost =
    EXACT_HOSTS.has(url.hostname) || HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix));
  const plain = url.protocol === "https:" && url.port === "" && !url.username && !url.password;
  return knownHost && plain ? url : null;
}

/** Asks Google for up to 600×900 px (the biggest it has within that), good enough for a book page. */
export function coverDownloadUrl(coverUrl: string): string {
  const url = allowedUrl(coverUrl);
  if (url?.hostname === "books.google.com") {
    url.searchParams.set("fife", "w600-h900");
    return url.toString();
  }
  return coverUrl;
}

async function readLimited(response: Response): Promise<Uint8Array | null> {
  const declared = Number(response.headers.get("Content-Length") ?? 0);
  if (declared > COVER_MAX_BYTES || !response.body) {
    return null;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > COVER_MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/**
 * Downloads a provider's cover so the library never depends on the provider (spec: "the cover is copied to
 * Storage when saving"). Answers `null` instead of failing: a book is still saved without its cover.
 */
export async function downloadCover(
  coverUrl: string,
  options: { fetch?: typeof fetch; timeoutMs?: number } = {},
): Promise<{ bytes: Uint8Array; type: CoverType } | null> {
  const fetchFn = options.fetch ?? fetch;
  const signal = AbortSignal.timeout(options.timeoutMs ?? 8000);
  let url = allowedUrl(coverUrl);
  try {
    for (let hop = 0; url && hop <= MAX_REDIRECTS; hop++) {
      const response = await fetchFn(url, { redirect: "manual", signal });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("Location");
        await response.body?.cancel();
        url = location ? allowedUrl(location, url.toString()) : null;
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        return null;
      }
      const bytes = await readLimited(response);
      const type = bytes && sniffCoverType(bytes);
      return bytes && type ? { bytes, type } : null;
    }
  } catch (cause) {
    console.error("Could not download a book cover", cause);
  }
  return null;
}
