import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";

import { signOut } from "../actions";
import { getCurrentUser } from "../current-user";

/**
 * Shows who is signed in and a sign-out button. Reads the session, so render it inside <Suspense>.
 * Temporary home for this UI: it moves to the top bar's user menu with the shell (T-029).
 */
export async function AccountStatus() {
  const [user, t] = await Promise.all([getCurrentUser(), getTranslations("auth.account")]);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm text-muted-foreground">
        {t("signedInAs", { email: user.email ?? "—" })}
      </p>
      <div className="flex gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/settings/password">{t("changePassword")}</Link>
        </Button>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm">
            {t("signOut")}
          </Button>
        </form>
      </div>
    </div>
  );
}
