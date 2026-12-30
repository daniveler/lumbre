import { describe, expect, it } from "vitest";

import { decideRoute, isPublicPath, safeNextPath } from "./route-guard";

describe("isPublicPath", () => {
  it.each(["/login", "/forgot-password", "/auth/callback", "/auth/confirm"])(
    "treats %s as public",
    (path) => {
      expect(isPublicPath(path)).toBe(true);
    },
  );

  it.each(["/", "/settings", "/apps/reading", "/loginx", "/authx", "/auth"])(
    "treats %s as protected",
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});

describe("safeNextPath", () => {
  it("keeps a same-origin path with its query string", () => {
    expect(safeNextPath("/apps/reading?tab=stats")).toBe("/apps/reading?tab=stats");
  });

  it.each([
    null,
    "",
    "apps",
    "//evil.example",
    "/\\evil.example",
    "https://evil.example",
    "/login",
    "/auth/callback",
  ])("falls back to / for %s", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});

describe("decideRoute", () => {
  it("lets a signed-in user through to a protected page", () => {
    expect(decideRoute({ pathname: "/settings", search: "", isAuthenticated: true })).toEqual({
      action: "next",
    });
  });

  it("sends an anonymous user to /login and remembers where they were going", () => {
    expect(
      decideRoute({ pathname: "/apps/reading", search: "?tab=stats", isAuthenticated: false }),
    ).toEqual({ action: "redirect", to: "/login?next=%2Fapps%2Freading%3Ftab%3Dstats" });
  });

  it("does not add next=/ for the home page", () => {
    expect(decideRoute({ pathname: "/", search: "", isAuthenticated: false })).toEqual({
      action: "redirect",
      to: "/login",
    });
  });

  it("lets an anonymous user see public pages", () => {
    expect(decideRoute({ pathname: "/login", search: "", isAuthenticated: false })).toEqual({
      action: "next",
    });
  });

  it("sends a signed-in user away from the login page to the next path", () => {
    expect(
      decideRoute({ pathname: "/login", search: "?next=%2Fsettings", isAuthenticated: true }),
    ).toEqual({ action: "redirect", to: "/settings" });
  });

  it("lets a signed-in user reach the auth callback routes", () => {
    expect(decideRoute({ pathname: "/auth/confirm", search: "", isAuthenticated: true })).toEqual({
      action: "next",
    });
  });

  it("shows the privacy policy to everyone, signed in or not", () => {
    for (const isAuthenticated of [false, true]) {
      expect(decideRoute({ pathname: "/privacy", search: "", isAuthenticated })).toEqual({
        action: "next",
      });
    }
  });
});
