import { useTranslations } from "next-intl";

/** Entry page of the app. The library replaces this placeholder (T-043, T-044). */
export function ReadingHome() {
  const t = useTranslations("reading");
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{t("name")}</h1>
      <p className="text-muted-foreground">{t("home.description")}</p>
      <p className="mt-6 text-sm text-muted-foreground">{t("home.comingSoon")}</p>
    </div>
  );
}
