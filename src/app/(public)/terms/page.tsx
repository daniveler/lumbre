import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { TermsOfService } from "@/core/legal/ui/terms-of-service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: `${t("terms.title")} · ${t("common.appName")}` };
}

export default function TermsPage() {
  return (
    <Suspense>
      <TermsOfService />
    </Suspense>
  );
}
