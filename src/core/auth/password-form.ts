import { z } from "zod";

import {
  EMAIL_LINK_TYPES,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
  type ConfirmLinkError,
  type EmailLink,
  type ForgotPasswordState,
  type NewPasswordFormError,
  type NewPasswordState,
} from "./form-state";
import { safeNextPath } from "./route-guard";

/**
 * Pure rules for the password flows (T-024): ask for a reset link, follow an email link, set a new password.
 * States, codes and limits live in `form-state.ts` (no Zod, safe for Client Components).
 */

type AuthErrorLike = { code?: string; status?: number };

// --- Forgot password -------------------------------------------------------------------------------------

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export function parseForgotPasswordForm(
  formData: FormData,
): { ok: true; email: string } | { ok: false } {
  const result = emailSchema.safeParse(formData.get("email") ?? "");
  return result.success ? { ok: true, email: result.data } : { ok: false };
}

/**
 * Only rate limits and server failures are reported. Anything else counts as sent, so the form never
 * reveals whether an account exists (Supabase itself answers the same for unknown emails).
 */
export function toResetRequestError(error: AuthErrorLike): ForgotPasswordState["formError"] {
  if (
    error.code === "over_email_send_rate_limit" ||
    error.code === "over_request_rate_limit" ||
    error.status === 429
  ) {
    return "tooManyRequests";
  }
  if (error.status === undefined || error.status >= 500) {
    return "unexpected";
  }
  return null;
}

// --- Email links -----------------------------------------------------------------------------------------

const emailLinkSchema = z.object({
  token_hash: z
    .string()
    .min(1)
    .max(512)
    .regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(EMAIL_LINK_TYPES),
  next: z.string().optional(),
});

/** Validates the query of `/auth/confirm` links (`token_hash`, `type`, `next`). */
export function parseEmailLink(params: Record<string, unknown>): EmailLink | null {
  const result = emailLinkSchema.safeParse({
    token_hash: params.token_hash,
    type: params.type,
    next: typeof params.next === "string" ? params.next : undefined,
  });
  if (!result.success) {
    return null;
  }
  const { token_hash, type, next } = result.data;
  return { tokenHash: token_hash, type, next: safeNextPath(next) };
}

export function toConfirmLinkError(error: AuthErrorLike): ConfirmLinkError {
  if (error.code === "over_request_rate_limit" || error.status === 429) {
    return "tooManyRequests";
  }
  if (error.status !== undefined && error.status >= 500) {
    return "unexpected";
  }
  // Expired, already used or tampered with: the user can only ask for a new link.
  return "invalidLink";
}

// --- New password ----------------------------------------------------------------------------------------

export type NewPasswordInput = { currentPassword: string | null; password: string };

/**
 * Validates the new password form. `requireCurrentPassword` comes from the session (see
 * `needsCurrentPassword`), never from the form, so a client cannot skip it.
 */
export function parseNewPasswordForm(
  formData: FormData,
  { requireCurrentPassword }: { requireCurrentPassword: boolean },
):
  | { ok: true; data: NewPasswordInput }
  | { ok: false; fieldErrors: NewPasswordState["fieldErrors"] } {
  const field = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const currentPassword = field("currentPassword");
  const password = field("password");
  const confirmPassword = field("confirmPassword");
  const fieldErrors: NewPasswordState["fieldErrors"] = {};

  if (requireCurrentPassword && currentPassword === "") {
    fieldErrors.currentPassword = "currentPasswordRequired";
  }
  // Length in characters for the minimum (what people count), in bytes for bcrypt's maximum.
  if ([...password].length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = "passwordTooShort";
  } else if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    fieldErrors.password = "passwordTooLong";
  }
  if (!fieldErrors.password && confirmPassword !== password) {
    fieldErrors.confirmPassword = "passwordsDoNotMatch";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  return {
    ok: true,
    data: { currentPassword: requireCurrentPassword ? currentPassword : null, password },
  };
}

/**
 * With `require_current_password`, Supabase skips the current password right after an email link or
 * one-time code. Mirrors that rule to decide whether the form shows the field. Checked against the local
 * stack: a recovery link leaves `amr: [{ method: "otp" }]`.
 */
const LINK_METHODS = new Set(["recovery", "invite", "otp", "magiclink", "email/signup"]);

export function needsCurrentPassword(authMethods: readonly string[]): boolean {
  return !authMethods.some((method) => LINK_METHODS.has(method));
}

export function toPasswordUpdateError(error: AuthErrorLike): NewPasswordFormError {
  switch (error.code) {
    case "current_password_invalid":
      return "currentPasswordIncorrect";
    case "same_password":
      return "samePassword";
    case "weak_password":
      return "weakPassword";
    case "reauthentication_needed":
    case "reauth_nonce_missing":
    // Only if our session rule and Supabase's disagree: signing in again makes them agree.
    case "current_password_required":
      return "reauthenticationNeeded";
    case "over_request_rate_limit":
      return "tooManyRequests";
  }
  if (error.status === 429) {
    return "tooManyRequests";
  }
  return "unexpected";
}
