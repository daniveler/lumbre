import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { getCurrentUser } from "@/core/auth/current-user";
import { SettingsSection } from "@/core/settings/ui/settings-section";

import { getAbandonedAfterMonths } from "../data/settings";
import { AbandonedSetting } from "./settings/abandoned-setting";

/** Reading's own settings (T-054), reached from the gear in the app header and from Settings → Apps. */
export async function ReadingSettingsPage() {
  const user = await getCurrentUser();
  const [months, t] = await Promise.all([
    getAbandonedAfterMonths(user.id),
    getTranslations("reading"),
  ]);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/apps/reading"
          className="-ml-1 flex items-center gap-1 self-start rounded-md px-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
          {t("book.backToLibrary")}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
      </div>
      <SettingsSection
        id="abandoned"
        title={t("settings.abandoned.title")}
        description={t("settings.abandoned.description")}
      >
        <AbandonedSetting saved={months} />
      </SettingsSection>
    </div>
  );
}
