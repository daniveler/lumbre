import { LayoutGridIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

/** Home without any enabled app: says so and leads to Settings → Apps. */
export function NoApps() {
  const t = useTranslations("home.noApps");
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
        <LayoutGridIcon aria-hidden className="size-5" />
      </span>
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <p className="max-w-sm text-muted-foreground">{t("description")}</p>
      <Button asChild className="mt-2">
        {/* A full page load: the Settings sections stream in, and only the browser keeps trying to scroll to
            #apps until it arrives (a client navigation gives up before). */}
        <a href="/settings#apps">{t("action")}</a>
      </Button>
    </div>
  );
}
