import "server-only";
import { AesGcmCipher } from "./aes-gcm-cipher";
import type { Cipher } from "./cipher";

export type { Cipher } from "./cipher";

let cached: Cipher | undefined;

/**
 * App-wide cipher built from `APP_ENCRYPTION_KEY` (base64, 32 bytes), used as key version `v1`.
 * Rotation: add the new key as a new version and keep the old one for decryption (see AesGcmCipher).
 */
export function getCipher(): Cipher {
  if (cached) return cached;

  const encoded = process.env.APP_ENCRYPTION_KEY;
  if (!encoded) throw new Error("APP_ENCRYPTION_KEY is not set");

  cached = new AesGcmCipher({
    keys: { v1: Buffer.from(encoded, "base64") },
    currentVersion: "v1",
  });
  return cached;
}
