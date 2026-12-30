let chosenOnThisPage = false;

/**
 * Applies a theme the user picked here (top bar or Settings) and remembers that they did, so `ThemeSync` does
 * not replace it with the profile's value if that arrives later (it streams in behind <Suspense>).
 */
export function chooseTheme(setTheme: (theme: string) => void, theme: string): void {
  chosenOnThisPage = true;
  setTheme(theme);
}

export function wasThemeChosenOnThisPage(): boolean {
  return chosenOnThisPage;
}

/** Tests only. */
export function resetThemeChoice(): void {
  chosenOnThisPage = false;
}
