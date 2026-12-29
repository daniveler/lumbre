import { useTranslations } from "next-intl";

// Placeholder: the sign-in form is built in T-022.
export default function LoginPage() {
  const t = useTranslations();
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-2 p-8">
      <h1 className="font-heading text-4xl font-semibold tracking-tight">{t("common.appName")}</h1>
      <p className="text-muted-foreground">{t("auth.login.subtitle")}</p>
    </main>
  );
}
