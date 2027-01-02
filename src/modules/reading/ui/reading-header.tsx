import { PlusIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

import { readingModule } from "../module";

/**
 * Header of the Reading app: the title, "Añadir libro" and the gear to the app's settings. The section tabs
 * (Biblioteca · Estadísticas · Recomendaciones) join it when those pages exist (T-049, T-051).
 */
export function ReadingHeader() {
  const t = useTranslations("reading");
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl leading-tight font-semibold tracking-tight">{t("library.title")}</h1>
      <div className="flex items-center gap-2">
        <Button asChild size="lg">
          <Link href="/apps/reading/add">
            <PlusIcon aria-hidden="true" />
            {t("library.addBook")}
          </Link>
        </Button>
        <Button asChild size="icon-lg" variant="outline">
          <Link
            href={readingModule.settingsPath}
            aria-label={t("settings.title")}
            title={t("settings.title")}
          >
            <SettingsIcon aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
