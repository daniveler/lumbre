import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PRIVACY_PATH, TERMS_PATH } from "@/core/auth/route-guard";

/**
 * Pages reached without a session (sign-in, password reset, email links): one centred card, with what Lumbre is
 * and links to the privacy policy and the terms underneath (the public home page Google's consent screen points to).
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("auth.footer");
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      {children}
      <footer className="flex max-w-sm flex-col items-center gap-1 text-center text-xs text-muted-foreground">
        <p>{t("about")}</p>
        <nav aria-label={t("legal")} className="flex gap-3">
          <Link href={PRIVACY_PATH} className="underline underline-offset-4 hover:text-foreground">
            {t("privacy")}
          </Link>
          <Link href={TERMS_PATH} className="underline underline-offset-4 hover:text-foreground">
            {t("terms")}
          </Link>
        </nav>
      </footer>
    </main>
  );
}
