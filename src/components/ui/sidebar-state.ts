/**
 * Cookie that remembers whether the desktop sidebar is expanded. Kept out of `sidebar.tsx` ("use client")
 * so Server Components can read it and render the right width on the first paint.
 */
export const SIDEBAR_COOKIE_NAME = "lumbre-sidebar";
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** The cookie holds "true" or "false"; anything else (or no cookie) means expanded. */
export function isSidebarOpen(cookieValue: string | undefined): boolean {
  return cookieValue !== "false";
}
