import { useTranslations } from "next-intl";

export default function Home() {
  const t = useTranslations("common");
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
      <h1 className="text-4xl font-semibold tracking-tight">{t("appName")}</h1>
      <p className="text-muted-foreground">{t("tagline")}</p>
    </main>
  );
}
