import { useTranslations } from "next-intl";

/** Home. The grid of app previews replaces this welcome text (T-035). */
export default function Home() {
  const t = useTranslations("common");
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">{t("appName")}</h1>
      <p className="text-muted-foreground">{t("tagline")}</p>
    </div>
  );
}
