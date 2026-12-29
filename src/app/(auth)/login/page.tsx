import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { safeNextPath } from "@/core/auth/route-guard";
import { LoginForm } from "@/core/auth/ui/login-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = useTranslations();
  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              {t("common.appName")}
            </h1>
          </CardTitle>
          <CardDescription>{t("auth.login.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          {/* searchParams is request data: it streams in behind a boundary (Cache Components). */}
          <Suspense fallback={<LoginForm next="/" />}>
            <LoginFormWithNext searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}

async function LoginFormWithNext({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return <LoginForm next={safeNextPath(typeof next === "string" ? next : null)} />;
}
