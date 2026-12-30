import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { PrivacyPolicy } from "@/core/legal/ui/privacy-policy";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: `${t("privacy.title")} · ${t("common.appName")}` };
}

export default function PrivacyPage() {
  return (
    <Suspense>
      <PrivacyPolicy />
    </Suspense>
  );
}
