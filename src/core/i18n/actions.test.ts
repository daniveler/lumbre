import { beforeEach, expect, test, vi } from "vitest";

import { setLocale } from "./actions";

const mocks = vi.hoisted(() => ({
  writeLocaleCookie: vi.fn(),
  updateProfileSettings: vi.fn(),
}));
vi.mock("./locale-cookie", () => ({ writeLocaleCookie: mocks.writeLocaleCookie }));
vi.mock("@/core/settings/profile", () => ({ updateProfileSettings: mocks.updateProfileSettings }));
vi.mock("@/core/auth/current-user", () => ({ getCurrentUser: async () => ({ id: "user-1" }) }));

beforeEach(() => {
  mocks.writeLocaleCookie.mockReset();
  mocks.updateProfileSettings.mockReset();
});

test("saves a supported locale in the profile and the cookie", async () => {
  expect(await setLocale("en")).toEqual({ ok: true });
  expect(mocks.updateProfileSettings).toHaveBeenCalledWith("user-1", { locale: "en" });
  expect(mocks.writeLocaleCookie).toHaveBeenCalledWith("en");
});

test("ignores locales the app does not support", async () => {
  expect(await setLocale("fr")).toEqual({ ok: false });
  expect(await setLocale("../es")).toEqual({ ok: false });
  expect(mocks.updateProfileSettings).not.toHaveBeenCalled();
  expect(mocks.writeLocaleCookie).not.toHaveBeenCalled();
});
