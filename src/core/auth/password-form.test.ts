import { describe, expect, it } from "vitest";

import {
  needsCurrentPassword,
  parseEmailLink,
  parseForgotPasswordForm,
  parseNewPasswordForm,
  toConfirmLinkError,
  toPasswordUpdateError,
  toResetRequestError,
} from "./password-form";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    data.set(key, value);
  }
  return data;
}

describe("parseForgotPasswordForm", () => {
  it("normalises a valid email", () => {
    expect(parseForgotPasswordForm(form({ email: " Daniel@Example.COM " }))).toEqual({
      ok: true,
      email: "daniel@example.com",
    });
  });

  it.each(["", "daniel", "daniel@", `${"a".repeat(250)}@example.com`])("rejects %j", (email) => {
    expect(parseForgotPasswordForm(form({ email }))).toEqual({ ok: false });
  });

  it("rejects a missing field", () => {
    expect(parseForgotPasswordForm(new FormData())).toEqual({ ok: false });
  });
});

describe("toResetRequestError", () => {
  it.each([
    [{ code: "over_email_send_rate_limit", status: 429 }, "tooManyRequests"],
    [{ status: 429 }, "tooManyRequests"],
    [{ code: "unexpected_failure", status: 500 }, "unexpected"],
    [{}, "unexpected"],
    // Not an error the user can act on, and reporting it could reveal which accounts exist.
    [{ code: "user_not_found", status: 400 }, null],
    [{ code: "validation_failed", status: 400 }, null],
  ] as const)("maps %o to %s", (error, expected) => {
    expect(toResetRequestError(error)).toBe(expected);
  });
});

describe("parseEmailLink", () => {
  const tokenHash = "pkce_0a1b2c3d4e5f";

  it("accepts a recovery link and keeps a safe next path", () => {
    expect(
      parseEmailLink({ token_hash: tokenHash, type: "recovery", next: "/settings/password" }),
    ).toEqual({ tokenHash, type: "recovery", next: "/settings/password" });
  });

  it("accepts an invitation link", () => {
    expect(parseEmailLink({ token_hash: tokenHash, type: "invite" })?.type).toBe("invite");
  });

  it.each([
    ["an absolute URL", "https://evil.example"],
    ["a protocol-relative URL", "//evil.example"],
    ["a public page", "/login"],
  ])("sends %s home instead of following it", (_, next) => {
    expect(parseEmailLink({ token_hash: tokenHash, type: "recovery", next })?.next).toBe("/");
  });

  it.each([
    ["a missing token", { type: "recovery" }],
    ["an empty token", { token_hash: "", type: "recovery" }],
    ["a token with odd characters", { token_hash: "abc<script>", type: "recovery" }],
    ["a type the app never sends", { token_hash: tokenHash, type: "signup" }],
    ["a missing type", { token_hash: tokenHash }],
  ])("rejects %s", (_, params) => {
    expect(parseEmailLink(params)).toBeNull();
  });
});

describe("toConfirmLinkError", () => {
  it.each([
    [{ code: "otp_expired", status: 403 }, "invalidLink"],
    [{ code: "validation_failed", status: 400 }, "invalidLink"],
    [{}, "invalidLink"],
    [{ code: "over_request_rate_limit", status: 429 }, "tooManyRequests"],
    [{ code: "unexpected_failure", status: 500 }, "unexpected"],
  ] as const)("maps %o to %s", (error, expected) => {
    expect(toConfirmLinkError(error)).toBe(expected);
  });
});

describe("parseNewPasswordForm", () => {
  const strong = "correct horse battery";

  it("accepts a new password with its confirmation and the current password", () => {
    expect(
      parseNewPasswordForm(
        form({ currentPassword: "old one", password: strong, confirmPassword: strong }),
        { requireCurrentPassword: true },
      ),
    ).toEqual({ ok: true, data: { currentPassword: "old one", password: strong } });
  });

  it("ignores a current password the session does not need", () => {
    expect(
      parseNewPasswordForm(
        form({ currentPassword: "sent anyway", password: strong, confirmPassword: strong }),
        { requireCurrentPassword: false },
      ),
    ).toEqual({ ok: true, data: { currentPassword: null, password: strong } });
  });

  it("asks for the current password when the session needs it", () => {
    expect(
      parseNewPasswordForm(form({ password: strong, confirmPassword: strong }), {
        requireCurrentPassword: true,
      }),
    ).toEqual({ ok: false, fieldErrors: { currentPassword: "currentPasswordRequired" } });
  });

  it("counts characters, not bytes, for the minimum length", () => {
    const elevenAccented = "ñ".repeat(11);
    const twelveAccented = "ñ".repeat(12);
    expect(
      parseNewPasswordForm(form({ password: elevenAccented, confirmPassword: elevenAccented }), {
        requireCurrentPassword: false,
      }),
    ).toEqual({ ok: false, fieldErrors: { password: "passwordTooShort" } });
    expect(
      parseNewPasswordForm(form({ password: twelveAccented, confirmPassword: twelveAccented }), {
        requireCurrentPassword: false,
      }).ok,
    ).toBe(true);
  });

  it("rejects passwords over bcrypt's 72-byte limit", () => {
    const tooLong = "ñ".repeat(37); // 74 bytes
    expect(
      parseNewPasswordForm(form({ password: tooLong, confirmPassword: tooLong }), {
        requireCurrentPassword: false,
      }),
    ).toEqual({ ok: false, fieldErrors: { password: "passwordTooLong" } });
  });

  it("requires the confirmation to match", () => {
    expect(
      parseNewPasswordForm(form({ password: strong, confirmPassword: `${strong}!` }), {
        requireCurrentPassword: false,
      }),
    ).toEqual({ ok: false, fieldErrors: { confirmPassword: "passwordsDoNotMatch" } });
  });

  it("reports every problem at once", () => {
    expect(
      parseNewPasswordForm(form({ password: "short", confirmPassword: "" }), {
        requireCurrentPassword: true,
      }),
    ).toEqual({
      ok: false,
      fieldErrors: { currentPassword: "currentPasswordRequired", password: "passwordTooShort" },
    });
  });
});

describe("needsCurrentPassword", () => {
  it("is required after a password sign-in", () => {
    expect(needsCurrentPassword(["password"])).toBe(true);
  });

  it("is required after an OAuth sign-in", () => {
    expect(needsCurrentPassword(["oauth"])).toBe(true);
  });

  it.each(["recovery", "invite", "otp", "magiclink"])("is skipped after a %s link", (method) => {
    expect(needsCurrentPassword([method])).toBe(false);
  });

  it("is required when the session carries no methods", () => {
    expect(needsCurrentPassword([])).toBe(true);
  });
});

describe("toPasswordUpdateError", () => {
  it.each([
    [{ code: "current_password_invalid", status: 400 }, "currentPasswordIncorrect"],
    [{ code: "current_password_required", status: 400 }, "reauthenticationNeeded"],
    [{ code: "same_password", status: 422 }, "samePassword"],
    [{ code: "weak_password", status: 422 }, "weakPassword"],
    [{ code: "reauthentication_needed", status: 400 }, "reauthenticationNeeded"],
    [{ code: "over_request_rate_limit", status: 429 }, "tooManyRequests"],
    [{ status: 429 }, "tooManyRequests"],
    [{ code: "unexpected_failure", status: 500 }, "unexpected"],
  ] as const)("maps %o to %s", (error, expected) => {
    expect(toPasswordUpdateError(error)).toBe(expected);
  });
});
