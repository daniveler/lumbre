import { readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Guards the Supabase Auth configuration as code (T-032): the local stack and both hosted projects must share
 * the security settings, and the hosted projects must only redirect to their own URLs.
 */

type AuthConfig = {
  site_url: string;
  additional_redirect_urls: string[];
  enable_signup: boolean;
  enable_anonymous_sign_ins: boolean;
  minimum_password_length: number;
  email: Record<string, boolean>;
};

function readAuthConfig(relativePath: string): AuthConfig {
  const path = join(process.cwd(), relativePath);
  const parsed = ts.parseConfigFileTextToJson(path, readFileSync(path, "utf8"));
  if (parsed.error) {
    throw new Error(`Cannot parse ${relativePath}`);
  }
  return (parsed.config as { auth: AuthConfig }).auth;
}

const configs = {
  local: readAuthConfig("supabase/config.jsonc"),
  demo: readAuthConfig("supabase/remote/demo/supabase/config.jsonc"),
  production: readAuthConfig("supabase/remote/production/supabase/config.jsonc"),
};

const securitySettings = (auth: AuthConfig) => ({
  enable_signup: auth.enable_signup,
  enable_anonymous_sign_ins: auth.enable_anonymous_sign_ins,
  minimum_password_length: auth.minimum_password_length,
  enable_confirmations: auth.email.enable_confirmations,
  double_confirm_changes: auth.email.double_confirm_changes,
  secure_password_change: auth.email.secure_password_change,
  require_current_password: auth.email.require_current_password,
});

describe("Supabase Auth configuration", () => {
  it.each(Object.entries(configs))("%s is invite-only with a strong password policy", (_, auth) => {
    expect(securitySettings(auth)).toEqual({
      enable_signup: false,
      enable_anonymous_sign_ins: false,
      minimum_password_length: 12,
      enable_confirmations: true,
      double_confirm_changes: true,
      secure_password_change: true,
      require_current_password: true,
    });
  });

  it.each([
    ["demo", "https://lumbre-demo-sandy.vercel.app"],
    ["production", "https://lumbre-coral.vercel.app"],
  ] as const)("%s redirects only to HTTPS URLs of its own deployment", (env, siteUrl) => {
    const auth = configs[env];
    expect(auth.site_url).toBe(siteUrl);
    for (const url of auth.additional_redirect_urls) {
      expect(url.startsWith("https://lumbre-")).toBe(true);
    }
  });

  it("never lets production redirect to demo or preview deployments", () => {
    expect(configs.production.additional_redirect_urls).toEqual([
      "https://lumbre-coral.vercel.app/**",
    ]);
  });
});
