import { getTranslations } from "next-intl/server";

import { getCurrentUser } from "@/core/auth/current-user";
import { getProfileSettings } from "@/core/settings/profile";
import { FeaturedAppSetting } from "@/core/settings/ui/featured-app-setting";

import { getEnabledModules } from "./enabled-modules";
import { saveFeaturedApp } from "./featured-app-actions";

/** Settings → Inicio → app destacada, with the user's enabled apps. Reads the session: render inside <Suspense>. */
export async function FeaturedAppSettingFromRegistry() {
  const [modules, user, t] = await Promise.all([
    getEnabledModules(),
    getCurrentUser(),
    getTranslations(),
  ]);
  const { featureLastOpened, featuredModuleId } = await getProfileSettings(user.id);
  return (
    <FeaturedAppSetting
      saved={{ featureLastOpened, featuredModuleId }}
      apps={modules.map(({ id }) => ({ id, name: t(`${id}.name`) }))}
      save={saveFeaturedApp}
    />
  );
}
