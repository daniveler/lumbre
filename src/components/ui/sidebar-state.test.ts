import { expect, test } from "vitest";

import { isSidebarOpen } from "./sidebar-state";

test("the sidebar is expanded unless the cookie says otherwise", () => {
  expect(isSidebarOpen(undefined)).toBe(true);
  expect(isSidebarOpen("true")).toBe(true);
  expect(isSidebarOpen("false")).toBe(false);
  expect(isSidebarOpen("garbage")).toBe(true);
});
