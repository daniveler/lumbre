/** How the library shows the books; remembered on the device in a cookie (spec: "remembered on the device"). */
export const libraryViews = ["list", "grid"] as const;
export type LibraryView = (typeof libraryViews)[number];

export const LIBRARY_VIEW_COOKIE = "lumbre-reading-view";

export function parseLibraryView(value: string | undefined): LibraryView {
  return value === "grid" ? "grid" : "list";
}
