import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/** Entry page of the app. The library replaces this placeholder (T-044). */
export function ReadingHome() {
  const t = useTranslations("reading");
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight">{t("name")}</h1>
      <p className="text-muted-foreground">{t("home.description")}</p>
      <p className="mt-6 text-sm text-muted-foreground">{t("home.comingSoon")}</p>
      <Button asChild className="mt-2 self-start">
        <Link href="/apps/reading/add">
          <PlusIcon aria-hidden="true" />
          {t("home.addBook")}
        </Link>
      </Button>
    </div>
  );
}
