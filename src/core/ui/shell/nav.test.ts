import { expect, test } from "vitest";

import { isNavItemActive } from "./nav";

test("home is active only on the home page", () => {
  expect(isNavItemActive("/", "/")).toBe(true);
  expect(isNavItemActive("/apps/reading", "/")).toBe(false);
});

test("other items are active on their page and its sub-pages", () => {
  expect(isNavItemActive("/apps/reading", "/apps/reading")).toBe(true);
  expect(isNavItemActive("/apps/reading/books/1", "/apps/reading")).toBe(true);
  expect(isNavItemActive("/apps/reading-list", "/apps/reading")).toBe(false);
  expect(isNavItemActive("/settings", "/apps/reading")).toBe(false);
});
