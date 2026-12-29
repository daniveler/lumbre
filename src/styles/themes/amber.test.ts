import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { contrastRatio, readTokens } from "../contrast";

const css = readFileSync(join(__dirname, "amber.css"), "utf8");

const modes = {
  light: readTokens(css, ':root[data-style="amber"]'),
  dark: readTokens(css, ':root[data-style="amber"].dark'),
};

/** Text on a surface: WCAG AA for normal text (4.5:1). */
const textPairs: Array<[foreground: string, background: string]> = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["muted-foreground", "background"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "card"],
  ["primary", "background"], // links and highlighted text
  ["primary", "card"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["success", "background"],
  ["success", "card"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
];

/** Focus indicators and other UI parts: WCAG AA for non-text contrast (3:1). */
const uiPairs: Array<[foreground: string, background: string]> = [
  ["ring", "background"],
  ["ring", "card"],
  ["sidebar-ring", "sidebar"],
];

describe.each(Object.entries(modes))("amber theme, %s mode", (_mode, tokens) => {
  function color(name: string): string {
    const value = tokens[name];
    if (!value) {
      throw new Error(`Missing token --${name}`);
    }
    return value;
  }

  it.each(textPairs)("%s on %s reaches 4.5:1", (fg, bg) => {
    expect(contrastRatio(color(fg), color(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(uiPairs)("%s on %s reaches 3:1", (fg, bg) => {
    expect(contrastRatio(color(fg), color(bg))).toBeGreaterThanOrEqual(3);
  });
});

describe("amber theme tokens", () => {
  it("defines the same tokens in light and dark mode", () => {
    expect(Object.keys(modes.dark).sort()).toEqual(Object.keys(modes.light).sort());
  });

  it("uses the agreed dark palette (ADR 0009)", () => {
    expect(modes.dark).toMatchObject({
      background: "#0f1115",
      card: "#181b21",
      border: "#2a2e36",
      foreground: "#e6e8eb",
      primary: "#f5a524",
    });
  });
});

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });
});
