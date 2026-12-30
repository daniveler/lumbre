"use server";

import { redirect } from "next/navigation";

import { afterSignIn } from "./after-sign-in";
import { getCurrentUser } from "./current-user";
import { authEmailLinksEnabled } from "./email-links";
import type {
  ConfirmLinkError,
  ForgotPasswordState,
  LoginState,
  NewPasswordState,
} from "./form-state";
import { parseLoginForm, toLoginFormError } from "./login-form";
import { loginUrlWithError, oauthCallbackUrl } from "./oauth";
import {
  needsCurrentPassword,
  parseEmailLink,
  parseForgotPasswordForm,
  parseNewPasswordForm,
  toConfirmLinkError,
  toPasswordUpdateError,
  toResetRequestError,
} from "./password-form";
import { requestOrigin } from "./request-origin";
import { LOGIN_PATH } from "./route-guard";
import { createSupabaseServerClient } from "./supabase-server";

/**
 * Signs in with email and password. On success the session cookies are written and the user is sent to
 * the (validated) `next` path; otherwise the form gets translatable error codes, never Supabase messages.
 */
export async function signIn(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = parseLoginForm(formData);
  const submittedEmail = String(formData.get("email") ?? "");

  if (!parsed.ok) {
    return { email: submittedEmail, fieldErrors: parsed.fieldErrors, formError: null };
  }

  const { email, password, next } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { email, fieldErrors: {}, formError: toLoginFormError(error) };
  }

  await afterSignIn(data.user.id);
  redirect(next);
}

/**
 * Starts "Sign in with Google": Supabase keeps the PKCE verifier in a cookie and returns Google's consent URL.
 * Google sends the user back through Supabase to `/auth/callback`, which finishes the sign-in. With sign-up
 * disabled, only Google accounts whose email matches an existing user get in (ADR 0007).
 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const nextValue = formData.get("next");
  const next = typeof nextValue === "string" ? nextValue : null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: oauthCallbackUrl(await requestOrigin(), next),
      // Let people with several Google accounts pick the one they were invited with.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("Could not start the Google sign-in", error);
    redirect(loginUrlWithError("oauthFailed", next));
  }
  redirect(data.url);
}

/** Ends the session on this device (local scope) and goes back to the login page. */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(LOGIN_PATH);
}

/**
 * Sends a password reset email. The link goes to `/auth/confirm` (see `supabase/templates/recovery.html`).
 * Always answers "sent" unless rate limited or Supabase fails, so it never reveals which accounts exist.
 */
export async function requestPasswordReset(
  _previous: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const submittedEmail = String(formData.get("email") ?? "");
  if (!authEmailLinksEnabled()) {
    return { email: submittedEmail, fieldError: null, formError: "unexpected", sent: false };
  }
  const parsed = parseForgotPasswordForm(formData);
  if (!parsed.ok) {
    return { email: submittedEmail, fieldError: "invalidEmail", formError: null, sent: false };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.email);
  const formError = error ? toResetRequestError(error) : null;
  return { email: parsed.email, fieldError: null, formError, sent: formError === null };
}

/**
 * Exchanges an email link token for a session. It runs on a button press, not on the GET of the link,
 * because mail scanners open links and would otherwise burn the one-time token before the user does.
 */
export async function confirmEmailLink(
  _previous: ConfirmLinkError | null,
  formData: FormData,
): Promise<ConfirmLinkError | null> {
  const link = parseEmailLink(Object.fromEntries(formData));
  if (!link) {
    return "invalidLink";
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ type: link.type, token_hash: link.tokenHash });
  if (error) {
    return toConfirmLinkError(error);
  }

  redirect(link.next);
}

/**
 * Sets a new password for the signed-in user. The current password is required unless the session comes
 * from an email link (recovery or invitation), mirroring Supabase's `require_current_password` rule.
 */
export async function updatePassword(
  _previous: NewPasswordState,
  formData: FormData,
): Promise<NewPasswordState> {
  const user = await getCurrentUser();
  const parsed = parseNewPasswordForm(formData, {
    requireCurrentPassword: needsCurrentPassword(user.authMethods),
  });
  if (!parsed.ok) {
    return { fieldErrors: parsed.fieldErrors, formError: null, done: false };
  }

  const { currentPassword, password } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({
    password,
    ...(currentPassword === null ? {} : { current_password: currentPassword }),
  });
  if (error) {
    return { fieldErrors: {}, formError: toPasswordUpdateError(error), done: false };
  }
  return { fieldErrors: {}, formError: null, done: true };
}
