import { getTranslations } from "next-intl/server";

import { isOAuthError } from "../oauth";

/** Explains why "Continue with Google" did not sign the user in (`/login?error=…`). Unknown codes show nothing. */
export async function OAuthErrorNotice({ error }: { error: unknown }) {
  if (!isOAuthError(error)) {
    return null;
  }
  const t = await getTranslations("auth.login.oauthErrors");
  return (
    <p
      role="alert"
      className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive"
    >
      {t(error)}
    </p>
  );
}
