import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { AccountStatus } from "@/core/auth/ui/account-status";

export default function Home() {
  const t = useTranslations("common");
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">{t("appName")}</h1>
        <p className="text-muted-foreground">{t("tagline")}</p>
      </div>
      <Suspense>
        <AccountStatus />
      </Suspense>
    </main>
  );
}
