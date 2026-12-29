"use server";

import { redirect } from "next/navigation";

import { parseLoginForm, toLoginFormError, type LoginState } from "./login-form";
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
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { email, fieldErrors: {}, formError: toLoginFormError(error) };
  }

  redirect(next);
}

/** Ends the session on this device (local scope) and goes back to the login page. */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(LOGIN_PATH);
}
