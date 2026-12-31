import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { getCurrentUser } from "@/core/auth/current-user";
import { pickFeaturedId, splitFeatured } from "@/core/home/featured";
import { loadSlides } from "@/core/home/load-slides";
import { HomeGrid } from "@/core/home/ui/home-grid";
import { NoApps } from "@/core/home/ui/no-apps";
import { PreviewCard, PreviewMessage, PreviewSlidesSkeleton } from "@/core/home/ui/preview-card";
import { PreviewCarousel } from "@/core/home/ui/preview-carousel";
import { defaultLocale, isLocale } from "@/core/i18n/locale";
import type { ModuleDefinition } from "@/core/modules/types";
import { getProfileSettings } from "@/core/settings/profile";

import { getEnabledModules } from "./enabled-modules";
import type { InstalledModule } from "./modules";

/**
 * The home grid: the user's enabled apps, the featured one large (docs/specs/home-previews.md). Reads the session
 * and the database, so render it behind <Suspense>. Each card waits for its own slides behind its own boundary.
 */
export async function HomePreviews() {
  const [modules, user, t] = await Promise.all([
    getEnabledModules(),
    getCurrentUser(),
    getTranslations("home"),
  ]);
  const settings = await getProfileSettings(user.id);
  const featuredId = pickFeaturedId(
    settings,
    modules.map(({ id }) => id),
  );
  const { featured, others } = splitFeatured(modules, featuredId);
  if (!featured) {
    return <NoApps />;
  }
  return (
    <HomeGrid
      featured={<ModuleCard definition={featured} featured />}
      others={others.map((definition) => ({
        key: definition.id,
        card: <ModuleCard definition={definition} featured={false} />,
      }))}
      othersLabel={t("otherApps")}
    />
  );
}

async function ModuleCard({
  definition,
  featured,
}: {
  definition: InstalledModule;
  featured: boolean;
}) {
  const t = await getTranslations();
  const { id, basePath, icon: Icon } = definition;
  // Every module catalog has a `name` (checked in modules.test.ts).
  const name = t(`${id}.name`);
  return (
    <PreviewCard
      name={name}
      href={basePath}
      icon={<Icon aria-hidden />}
      openText={t("home.open")}
      openLabel={t("home.openApp", { app: name })}
      featured={featured}
    >
      <Suspense fallback={<PreviewSlidesSkeleton />}>
        <ModuleSlides definition={definition} />
      </Suspense>
    </PreviewCard>
  );
}

async function ModuleSlides({ definition }: { definition: ModuleDefinition }) {
  const [user, locale, t] = await Promise.all([
    getCurrentUser(),
    getLocale(),
    getTranslations("home"),
  ]);
  const [result, { previewIntervalS }] = await Promise.all([
    loadSlides(definition.id, definition.preview, {
      userId: user.id,
      locale: isLocale(locale) ? locale : defaultLocale,
    }),
    // Cached per request: one profile read for every card.
    getProfileSettings(user.id),
  ]);
  switch (result.status) {
    case "ready":
      return <PreviewCarousel slides={result.slides} intervalS={previewIntervalS} />;
    case "empty":
      return <PreviewMessage>{t("empty")}</PreviewMessage>;
    case "error":
      return <PreviewMessage tone="error">{t("error")}</PreviewMessage>;
  }
}
