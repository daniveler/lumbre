import { describe, expect, it } from "vitest";

import { coverPath, coverPathOwner, sniffCoverType } from "./covers";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

describe("sniffCoverType", () => {
  it("recognises JPEG, PNG and WebP by their first bytes", () => {
    expect(sniffCoverType(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0))).toBe("image/jpeg");
    expect(sniffCoverType(bytes(0x89, ...ascii("PNG"), 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe(
      "image/png",
    );
    expect(sniffCoverType(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBPVP8 ")))).toBe(
      "image/webp",
    );
  });

  it("refuses anything else, whatever it claims to be", () => {
    expect(sniffCoverType(bytes(...ascii("GIF89a")))).toBeNull();
    expect(sniffCoverType(bytes(...ascii("<svg xmlns")))).toBeNull();
    expect(sniffCoverType(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WAVE")))).toBeNull();
    expect(sniffCoverType(bytes(0xff, 0xd8))).toBeNull();
    expect(sniffCoverType(bytes())).toBeNull();
  });
});

describe("coverPath / coverPathOwner", () => {
  const user = "0b7e6f8a-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
  const book = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f";
  const file = "2d3e4f5a-6b7c-4d8e-9f0a-1b2c3d4e5f6a";

  it("puts the cover in the owner's folder and reads the owner back", () => {
    const path = coverPath(user, book, file, "image/webp");
    expect(path).toBe(`${user}/${book}/${file}.webp`);
    expect(coverPathOwner(path)).toBe(user);
  });

  it("refuses paths it did not build", () => {
    expect(coverPathOwner(`${user}/../${book}/${file}.jpg`)).toBeNull();
    expect(coverPathOwner(`${user}/${book}/${file}.svg`)).toBeNull();
    expect(coverPathOwner(`${user}/${file}.jpg`)).toBeNull();
    expect(coverPathOwner("")).toBeNull();
  });
});
