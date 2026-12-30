import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { authEmailLinksEnabled } from "@/core/auth/email-links";
import { safeNextPath } from "@/core/auth/route-guard";
import { AuthCard } from "@/core/auth/ui/auth-card";
import { GoogleSignInForm } from "@/core/auth/ui/google-sign-in-form";
import { LoginForm } from "@/core/auth/ui/login-form";
import { OAuthErrorNotice } from "@/core/auth/ui/oauth-error-notice";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = useTranslations();
  // searchParams is request data, so the parts that need it stream in behind boundaries (Cache Components).
  // Only those parts wait: swapping a whole form would drop what the user already typed.
  const nextField = (
    <Suspense fallback={null}>
      <NextPathField searchParams={searchParams} />
    </Suspense>
  );
  return (
    <AuthCard title={t("common.appName")} description={t("auth.login.subtitle")}>
      <Suspense fallback={null}>
        <ErrorFromQuery searchParams={searchParams} />
      </Suspense>
      <GoogleSignInForm nextField={nextField} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("auth.login.orEmail")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <LoginForm showForgotPassword={authEmailLinksEnabled()} nextField={nextField} />
    </AuthCard>
  );
}

async function NextPathField({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return (
    <input type="hidden" name="next" value={safeNextPath(typeof next === "string" ? next : null)} />
  );
}

async function ErrorFromQuery({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  return <OAuthErrorNotice error={error} />;
}
