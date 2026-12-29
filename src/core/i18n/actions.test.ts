import { beforeEach, expect, test, vi } from "vitest";

import { setLocale } from "./actions";
import { LOCALE_COOKIE } from "./locale";

const cookieStore = vi.hoisted(() => ({ set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

beforeEach(() => {
  cookieStore.set.mockReset();
});

test("stores a supported locale in the locale cookie for a year", async () => {
  await setLocale("en");
  expect(cookieStore.set).toHaveBeenCalledWith(LOCALE_COOKIE, "en", {
    path: "/",
    maxAge: 31_536_000,
    sameSite: "lax",
    httpOnly: true,
  });
});

test("ignores locales the app does not support", async () => {
  await setLocale("fr");
  await setLocale("../es");
  expect(cookieStore.set).not.toHaveBeenCalled();
});
