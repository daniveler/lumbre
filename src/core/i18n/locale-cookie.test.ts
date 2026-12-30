import { expect, test, vi } from "vitest";

import { LOCALE_COOKIE } from "./locale";
import { writeLocaleCookie } from "./locale-cookie";

vi.mock("server-only", () => ({}));
const cookieStore = vi.hoisted(() => ({ set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

test("keeps the locale for a year, out of reach of scripts", async () => {
  await writeLocaleCookie("en");
  expect(cookieStore.set).toHaveBeenCalledWith(LOCALE_COOKIE, "en", {
    path: "/",
    maxAge: 31_536_000,
    sameSite: "lax",
    httpOnly: true,
  });
});
