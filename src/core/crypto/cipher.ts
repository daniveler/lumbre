/**
 * Port for application-level encryption of sensitive fields (ADR 0005).
 * Implementations must be authenticated (tampering is detected) and must embed the key version in the output so
 * that keys can be rotated without re-encrypting existing data first.
 */
export interface Cipher {
  encrypt(plaintext: string): string;
  decrypt(ciphertext: string): string;
}
