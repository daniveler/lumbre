import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/** Translated "not found" content, shared by the root 404 and the one inside the shell. */
export function NotFoundMessage() {
  const t = useTranslations("notFound");
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("description")}</p>
      <Button asChild variant="outline" className="mt-3">
        <Link href="/">{t("goHome")}</Link>
      </Button>
    </div>
  );
}
