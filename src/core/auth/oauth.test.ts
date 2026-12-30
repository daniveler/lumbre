import { describe, expect, it } from "vitest";

import { isOAuthError, loginUrlWithError, oauthCallbackUrl, toOAuthError } from "./oauth";

describe("oauthCallbackUrl", () => {
  it("returns to the callback on the same origin, with the page the user wanted", () => {
    expect(oauthCallbackUrl("https://lumbre.example", "/settings")).toBe(
      "https://lumbre.example/auth/callback?next=%2Fsettings",
    );
  });

  it("drops a next path that is not safe or not needed", () => {
    expect(oauthCallbackUrl("https://lumbre.example", "//evil.example")).toBe(
      "https://lumbre.example/auth/callback",
    );
    expect(oauthCallbackUrl("https://lumbre.example", "/")).toBe(
      "https://lumbre.example/auth/callback",
    );
  });
});

describe("toOAuthError", () => {
  const params = (query: string) => new URLSearchParams(query);

  it("recognises a Google account that matches no invited user", () => {
    expect(
      toOAuthError(
        params(
          "error=access_denied&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance",
        ),
      ),
    ).toBe("signupDisabled");
    expect(toOAuthError(params("error=server_error&error_description=Signups+not+allowed"))).toBe(
      "signupDisabled",
    );
  });

  it("recognises that the user cancelled at Google", () => {
    expect(toOAuthError(params("error=access_denied"))).toBe("cancelled");
  });

  it("treats anything else, including no error at all, as a generic failure", () => {
    expect(toOAuthError(params("error=server_error&error_code=bad_oauth_state"))).toBe(
      "oauthFailed",
    );
    expect(toOAuthError(params(""))).toBe("oauthFailed");
  });
});

describe("loginUrlWithError", () => {
  it("keeps a safe next path", () => {
    expect(loginUrlWithError("cancelled", "/settings")).toBe(
      "/login?error=cancelled&next=%2Fsettings",
    );
    expect(loginUrlWithError("oauthFailed", "https://evil.example")).toBe(
      "/login?error=oauthFailed",
    );
  });
});

it("isOAuthError accepts only known codes", () => {
  expect(isOAuthError("signupDisabled")).toBe(true);
  expect(isOAuthError("<script>")).toBe(false);
  expect(isOAuthError(null)).toBe(false);
});
