import { describe, expect, it } from "vitest";

import { parseLoginForm, toLoginFormError } from "./login-form";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    data.set(key, value);
  }
  return data;
}

describe("parseLoginForm", () => {
  it("accepts a valid email and password and keeps a safe next path", () => {
    expect(
      parseLoginForm(
        form({ email: "  Daniel@Example.com ", password: "secret", next: "/settings" }),
      ),
    ).toEqual({
      ok: true,
      data: { email: "daniel@example.com", password: "secret", next: "/settings" },
    });
  });

  it("does not trim or validate the password beyond being present", () => {
    const result = parseLoginForm(form({ email: "a@b.co", password: " x " }));
    expect(result).toEqual({ ok: true, data: { email: "a@b.co", password: " x ", next: "/" } });
  });

  it("replaces an unsafe next path with the home page", () => {
    const result = parseLoginForm(
      form({ email: "a@b.co", password: "x", next: "https://evil.example" }),
    );
    expect(result.ok && result.data.next).toBe("/");
  });

  it.each([
    [{ email: "not-an-email", password: "x" }, ["email"]],
    [{ email: "a@b.co", password: "" }, ["password"]],
    [{ email: "", password: "" }, ["email", "password"]],
    [{}, ["email", "password"]],
  ])("reports invalid fields for %o", (fields, invalid) => {
    const result = parseLoginForm(form(fields));
    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.fieldErrors).sort()).toEqual(invalid);
  });

  it("rejects absurdly long input instead of sending it to Supabase", () => {
    const result = parseLoginForm(form({ email: `${"a".repeat(300)}@b.co`, password: "x" }));
    expect(result.ok).toBe(false);
  });
});

describe("toLoginFormError", () => {
  it.each([
    [{ code: "invalid_credentials", status: 400 }, "invalidCredentials"],
    [{ code: "user_not_found", status: 404 }, "invalidCredentials"],
    [{ code: "email_not_confirmed", status: 400 }, "emailNotConfirmed"],
    [{ code: "over_request_rate_limit", status: 429 }, "tooManyRequests"],
    [{ status: 429 }, "tooManyRequests"],
    [{ code: "unexpected_failure", status: 500 }, "unexpected"],
    [{}, "unexpected"],
  ] as const)("maps %o to %s", (error, expected) => {
    expect(toLoginFormError(error)).toBe(expected);
  });
});
