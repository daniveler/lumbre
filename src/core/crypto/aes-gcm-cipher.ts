import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { Cipher } from "./cipher";

const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

export type AesGcmCipherOptions = {
  /** Keys by version label, e.g. `{ v1: <32 bytes> }`. Old versions stay here so old data can be read. */
  keys: Record<string, Buffer>;
  /** Version used to encrypt new values. */
  currentVersion: string;
};

/**
 * AES-256-GCM with a random 96-bit IV per value.
 * Output format: `<version>:<base64url(iv | ciphertext | authTag)>`.
 */
export class AesGcmCipher implements Cipher {
  private readonly keys: ReadonlyMap<string, Buffer>;
  private readonly currentVersion: string;

  constructor({ keys, currentVersion }: AesGcmCipherOptions) {
    for (const [version, key] of Object.entries(keys)) {
      if (version.includes(":")) throw new Error(`Key version "${version}" must not contain ":"`);
      if (key.length !== KEY_BYTES) throw new Error(`Key "${version}" must be ${KEY_BYTES} bytes`);
    }
    if (!(currentVersion in keys)) {
      throw new Error(`Current key version "${currentVersion}" has no key`);
    }
    this.keys = new Map(Object.entries(keys));
    this.currentVersion = currentVersion;
  }

  encrypt(plaintext: string): string {
    const key = this.keys.get(this.currentVersion)!;
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const payload = Buffer.concat([iv, encrypted, cipher.getAuthTag()]);
    return `${this.currentVersion}:${payload.toString("base64url")}`;
  }

  decrypt(ciphertext: string): string {
    const separator = ciphertext.indexOf(":");
    if (separator <= 0) throw new Error("Malformed ciphertext: missing key version");

    const version = ciphertext.slice(0, separator);
    const key = this.keys.get(version);
    if (!key) throw new Error(`Unknown key version "${version}"`);

    const payload = Buffer.from(ciphertext.slice(separator + 1), "base64url");
    if (payload.length < IV_BYTES + TAG_BYTES) throw new Error("Malformed ciphertext: too short");

    const iv = payload.subarray(0, IV_BYTES);
    const tag = payload.subarray(payload.length - TAG_BYTES);
    const encrypted = payload.subarray(IV_BYTES, payload.length - TAG_BYTES);

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    // final() throws if the auth tag does not match (tampering or wrong key).
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  }
}
