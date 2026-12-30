"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import type { Theme } from "@/core/db/constants";

import { wasThemeChosenOnThisPage } from "./theme-choice";

/**
 * Applies the theme saved in the profile when it differs from this browser's (chosen on another device).
 * It acts only when the saved value changes, and never after the user picked a theme on this page: that choice
 * is being saved, and the profile value may arrive after it.
 */
export function ThemeSync({ saved }: { saved: Theme }) {
  const { theme, setTheme } = useTheme();
  const applied = useRef<Theme | null>(null);

  useEffect(() => {
    if (applied.current === saved) {
      return;
    }
    applied.current = saved;
    if (!wasThemeChosenOnThisPage() && theme !== saved) {
      setTheme(saved);
    }
  }, [saved, theme, setTheme]);

  return null;
}
