import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/**
 * Header of the Reading app: the title and "Añadir libro". The section tabs (Biblioteca · Estadísticas ·
 * Recomendaciones) and the settings gear join it when those pages exist (T-049, T-051, T-054).
 */
export function ReadingHeader() {
  const t = useTranslations("reading.library");
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl leading-tight font-semibold tracking-tight">{t("title")}</h1>
      <Button asChild size="lg">
        <Link href="/apps/reading/add">
          <PlusIcon aria-hidden="true" />
          {t("addBook")}
        </Link>
      </Button>
    </div>
  );
}
