import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { HomeGridSkeleton } from "@/core/home/ui/preview-card";
import { HomePreviews } from "@/registry/home-previews";

/** Home: the user's apps at a glance (docs/specs/home-previews.md). */
export default function Home() {
  const t = useTranslations("home");
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      {/* The grid reads the session and the user's apps: request data, behind a boundary. */}
      <Suspense fallback={<HomeGridSkeleton />}>
        <HomePreviews />
      </Suspense>
    </div>
  );
}
