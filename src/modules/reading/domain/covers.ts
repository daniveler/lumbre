/** Covers are stored as JPEG, PNG or WebP, up to 2 MB (docs/specs/reading.md, T-043). */
export const COVER_MAX_BYTES = 2 * 1024 * 1024;

export const coverTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export type CoverType = (typeof coverTypes)[number];

const EXTENSIONS: Record<CoverType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function coverExtension(type: CoverType): string {
  return EXTENSIONS[type];
}

const startsWith = (bytes: Uint8Array, signature: readonly number[], offset = 0) =>
  bytes.length >= offset + signature.length &&
  signature.every((byte, i) => bytes[offset + i] === byte);

/**
 * The image type from the file's first bytes. The declared type (a browser's `File.type`, a server's
 * `Content-Type`) is never trusted: a cover is stored as what its bytes say, or refused.
 */
export function sniffCoverType(bytes: Uint8Array): CoverType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  // "RIFF" <size> "WEBP"
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Storage path of a cover: the owner's folder first (the bucket's policies check it), then the book, then a
 * random name, so a changed cover gets a new URL and browsers can cache covers forever.
 */
export function coverPath(userId: string, bookId: string, fileId: string, type: CoverType): string {
  return `${userId}/${bookId}/${fileId}.${coverExtension(type)}`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const COVER_PATH = new RegExp(`^(${UUID})/(${UUID})/(${UUID})\\.(jpg|png|webp)$`);

/** The owner of a cover path built by `coverPath`, or `null` for anything else. */
export function coverPathOwner(path: string): string | null {
  return COVER_PATH.exec(path)?.[1] ?? null;
}

/** Where the app serves a stored cover (the covers route checks the session and the owner). */
export function coverSrc(path: string): string {
  return `/apps/reading/covers/${path}`;
}
