import { z } from "zod";

import type { LoginFieldError, LoginFormError } from "./form-state";
import { safeNextPath } from "./route-guard";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email({ error: "invalidEmail" })),
  // The password policy applies when setting a password, not when signing in: any non-empty value is tried.
  password: z
    .string()
    .min(1, { error: "passwordRequired" })
    .max(1024, { error: "passwordRequired" }),
  next: z.string().optional(),
});

export type LoginInput = { email: string; password: string; next: string };

export type ParsedLoginForm =
  | { ok: true; data: LoginInput }
  | { ok: false; fieldErrors: Partial<Record<"email" | "password", LoginFieldError>> };

export function parseLoginForm(formData: FormData): ParsedLoginForm {
  const result = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    next: formData.get("next") ?? undefined,
  });

  if (!result.success) {
    const fieldErrors: Partial<Record<"email" | "password", LoginFieldError>> = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (field === "email") {
        fieldErrors.email = "invalidEmail";
      } else if (field === "password") {
        fieldErrors.password = "passwordRequired";
      }
    }
    return { ok: false, fieldErrors };
  }

  const { email, password, next } = result.data;
  return { ok: true, data: { email, password, next: safeNextPath(next) } };
}

/**
 * Maps a Supabase Auth error to a translatable code. Unknown errors become `unexpected` so raw messages
 * never reach the UI. A wrong password and an unknown email share `invalidCredentials` (no user enumeration).
 */
export function toLoginFormError(error: { code?: string; status?: number }): LoginFormError {
  switch (error.code) {
    case "invalid_credentials":
    case "user_not_found":
      return "invalidCredentials";
    case "email_not_confirmed":
      return "emailNotConfirmed";
    case "over_request_rate_limit":
      return "tooManyRequests";
  }
  if (error.status === 429) {
    return "tooManyRequests";
  }
  return "unexpected";
}
