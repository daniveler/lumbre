/**
 * States, error codes and limits shared by the auth forms (client) and their actions and parsers (server).
 * Dependency-free on purpose: importing it from a Client Component must not pull Zod into the browser.
 * Error codes are translation keys (`auth.*.errors.*`); raw Supabase messages never reach the UI.
 */

// --- Sign in ---------------------------------------------------------------------------------------------

export type LoginFieldError = "invalidEmail" | "passwordRequired";

/** Errors about the whole form, shown above the submit button. */
export type LoginFormError =
  "invalidCredentials" | "emailNotConfirmed" | "tooManyRequests" | "unexpected";

/** What the sign-in action returns to the form when it does not redirect. */
export type LoginState = {
  email: string;
  fieldErrors: Partial<Record<"email" | "password", LoginFieldError>>;
  formError: LoginFormError | null;
};

export const initialLoginState: LoginState = { email: "", fieldErrors: {}, formError: null };

// --- Forgot password -------------------------------------------------------------------------------------

export type ForgotPasswordState = {
  email: string;
  fieldError: "invalidEmail" | null;
  formError: "tooManyRequests" | "unexpected" | null;
  sent: boolean;
};

export const initialForgotPasswordState: ForgotPasswordState = {
  email: "",
  fieldError: null,
  formError: null,
  sent: false,
};

// --- Email links -----------------------------------------------------------------------------------------

/** Email link types this app sends: password recovery now, invitations with T-025. */
export const EMAIL_LINK_TYPES = ["recovery", "invite"] as const;
export type EmailLinkType = (typeof EMAIL_LINK_TYPES)[number];

export type EmailLink = { tokenHash: string; type: EmailLinkType; next: string };

export type ConfirmLinkError = "invalidLink" | "tooManyRequests" | "unexpected";

// --- New password ----------------------------------------------------------------------------------------

/** Same minimum as Supabase Auth (`minimum_password_length`, enforced by auth-config.test.ts). */
export const MIN_PASSWORD_LENGTH = 12;
/** bcrypt only uses the first 72 bytes; refuse longer passwords instead of silently truncating them. */
export const MAX_PASSWORD_BYTES = 72;

export type NewPasswordField = "currentPassword" | "password" | "confirmPassword";

export type NewPasswordFieldError =
  "currentPasswordRequired" | "passwordTooShort" | "passwordTooLong" | "passwordsDoNotMatch";

export type NewPasswordFormError =
  | "currentPasswordIncorrect"
  | "samePassword"
  | "weakPassword"
  | "reauthenticationNeeded"
  | "tooManyRequests"
  | "unexpected";

export type NewPasswordState = {
  fieldErrors: Partial<Record<NewPasswordField, NewPasswordFieldError>>;
  formError: NewPasswordFormError | null;
  done: boolean;
};

export const initialNewPasswordState: NewPasswordState = {
  fieldErrors: {},
  formError: null,
  done: false,
};
