import { render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { chooseTheme, resetThemeChoice } from "./theme-choice";
import { ThemeSync } from "./theme-sync";

const themes = vi.hoisted(() => ({ theme: "light", setTheme: vi.fn() }));
vi.mock("next-themes", () => ({ useTheme: () => themes }));

beforeEach(() => {
  themes.theme = "light";
  themes.setTheme.mockReset();
  resetThemeChoice();
});

test("applies the profile's theme when this browser has another one", () => {
  render(<ThemeSync saved="dark" />);
  expect(themes.setTheme).toHaveBeenCalledWith("dark");
});

test("does nothing when the browser already matches", () => {
  render(<ThemeSync saved="light" />);
  expect(themes.setTheme).not.toHaveBeenCalled();
});

test("keeps a theme the user just picked on this page, even if the profile arrives later", () => {
  chooseTheme(themes.setTheme, "dark");
  themes.setTheme.mockClear();
  themes.theme = "dark";

  render(<ThemeSync saved="system" />);
  expect(themes.setTheme).not.toHaveBeenCalled();
});

test("applies the saved theme once, not on every local change", () => {
  const { rerender } = render(<ThemeSync saved="dark" />);
  expect(themes.setTheme).toHaveBeenCalledTimes(1);

  themes.theme = "system";
  rerender(<ThemeSync saved="dark" />);
  expect(themes.setTheme).toHaveBeenCalledTimes(1);
});
