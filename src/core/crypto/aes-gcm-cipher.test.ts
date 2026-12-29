import { randomBytes } from "node:crypto";
import { describe, expect, test } from "vitest";
import { AesGcmCipher } from "./aes-gcm-cipher";

const keyA = randomBytes(32);
const keyB = randomBytes(32);

describe("AesGcmCipher", () => {
  test("decrypts what it encrypts, including unicode text", () => {
    const cipher = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });
    const plaintext = "Notas de «Cumbres Borrascosas» — ¡muy enrevesada! 📚";

    expect(cipher.decrypt(cipher.encrypt(plaintext))).toBe(plaintext);
  });

  test("handles the empty string", () => {
    const cipher = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });

    expect(cipher.decrypt(cipher.encrypt(""))).toBe("");
  });

  test("prefixes the ciphertext with the key version and never leaks the plaintext", () => {
    const cipher = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });
    const ciphertext = cipher.encrypt("secret note");

    expect(ciphertext.startsWith("v1:")).toBe(true);
    expect(ciphertext).not.toContain("secret note");
  });

  test("uses a fresh IV, so the same plaintext encrypts differently each time", () => {
    const cipher = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });

    expect(cipher.encrypt("same")).not.toBe(cipher.encrypt("same"));
  });

  test("rejects tampered ciphertext", () => {
    const cipher = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });
    const ciphertext = cipher.encrypt("amount: 1200");
    const payload = Buffer.from(ciphertext.slice(3), "base64url");
    payload[payload.length - 1]! ^= 0x01;
    const tampered = `v1:${payload.toString("base64url")}`;

    expect(() => cipher.decrypt(tampered)).toThrow();
  });

  test("rejects ciphertext produced with a different key", () => {
    const writer = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });
    const reader = new AesGcmCipher({ keys: { v1: keyB }, currentVersion: "v1" });

    expect(() => reader.decrypt(writer.encrypt("hello"))).toThrow();
  });

  test("still decrypts values written with an older key after rotation", () => {
    const before = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });
    const after = new AesGcmCipher({ keys: { v1: keyA, v2: keyB }, currentVersion: "v2" });
    const old = before.encrypt("written before rotation");

    expect(after.decrypt(old)).toBe("written before rotation");
    expect(after.encrypt("new").startsWith("v2:")).toBe(true);
  });

  test("fails clearly on an unknown key version or malformed input", () => {
    const cipher = new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v1" });

    expect(() => cipher.decrypt("v9:abc")).toThrow(/unknown key version/i);
    expect(() => cipher.decrypt("not-encrypted")).toThrow(/malformed/i);
    expect(() => cipher.decrypt("v1:")).toThrow(/malformed/i);
  });

  test("requires 32-byte keys and a current version that exists", () => {
    expect(() => new AesGcmCipher({ keys: { v1: randomBytes(16) }, currentVersion: "v1" })).toThrow(
      /32 bytes/,
    );
    expect(() => new AesGcmCipher({ keys: { v1: keyA }, currentVersion: "v2" })).toThrow(
      /current key version/i,
    );
  });
});
