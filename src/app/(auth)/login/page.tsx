import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { authEmailLinksEnabled } from "@/core/auth/email-links";
import { safeNextPath } from "@/core/auth/route-guard";
import { AuthCard } from "@/core/auth/ui/auth-card";
import { LoginForm } from "@/core/auth/ui/login-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = useTranslations();
  return (
    <AuthCard title={t("common.appName")} description={t("auth.login.subtitle")}>
      <LoginForm
        showForgotPassword={authEmailLinksEnabled()}
        nextField={
          // searchParams is request data, so it streams in behind a boundary (Cache Components). Only this
          // hidden field waits: swapping the whole form would drop what the user already typed.
          <Suspense fallback={null}>
            <NextPathField searchParams={searchParams} />
          </Suspense>
        }
      />
    </AuthCard>
  );
}

async function NextPathField({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return (
    <input type="hidden" name="next" value={safeNextPath(typeof next === "string" ? next : null)} />
  );
}
