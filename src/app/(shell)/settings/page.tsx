import { KeyRoundIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/auth/current-user";
import { getProfileSettings } from "@/core/settings/profile";
import { LanguageSetting } from "@/core/settings/ui/language-setting";
import { PreviewIntervalSetting } from "@/core/settings/ui/preview-interval-setting";
import { ScrollToHash } from "@/core/settings/ui/scroll-to-hash";
import { SettingsSection } from "@/core/settings/ui/settings-section";
import { ThemeSetting } from "@/core/settings/ui/theme-setting";
import { FeaturedAppSettingFromRegistry } from "@/registry/featured-app-setting";
import { ModuleSettingsList } from "@/registry/module-settings";

export default function SettingsPage() {
  const t = useTranslations("settings");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      {/* The sections read the session and the profile: request data, behind a boundary. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SettingsSections />
      </Suspense>
    </div>
  );
}

async function SettingsSections() {
  const user = await getCurrentUser();
  const [settings, t] = await Promise.all([getProfileSettings(user.id), getTranslations()]);
  return (
    <>
      <SettingsSection
        id="appearance"
        title={t("settings.appearance.title")}
        description={t("settings.appearance.description")}
      >
        <ThemeSetting saved={settings.theme} />
      </SettingsSection>
      <SettingsSection
        id="language"
        title={t("settings.language.title")}
        description={t("settings.language.description")}
      >
        <LanguageSetting />
      </SettingsSection>
      <SettingsSection
        id="home"
        title={t("settings.home.title")}
        description={t("settings.home.description")}
      >
        <div className="flex flex-col gap-6">
          <FeaturedAppSettingFromRegistry />
          <Separator />
          <PreviewIntervalSetting saved={settings.previewIntervalS} />
        </div>
      </SettingsSection>
      <SettingsSection
        id="apps"
        title={t("settings.apps.title")}
        description={t("settings.apps.description")}
      >
        <Suspense fallback={<Skeleton className="h-12 w-full" />}>
          <ModuleSettingsList />
        </Suspense>
      </SettingsSection>
      <SettingsSection
        id="account"
        title={t("settings.account.title")}
        description={t("settings.account.description")}
      >
        <Button asChild variant="outline">
          <Link href="/settings/password">
            <KeyRoundIcon />
            {t("auth.account.changePassword")}
          </Link>
        </Button>
      </SettingsSection>
      <ScrollToHash />
    </>
  );
}
