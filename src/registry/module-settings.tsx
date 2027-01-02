import { getTranslations } from "next-intl/server";

import { ModuleSettings } from "@/core/settings/ui/module-settings";

import { getModuleChoices } from "./enabled-modules";
import { saveModuleSettings } from "./module-settings-actions";

/** Settings → Apps, filled from the registry. Reads the session and the database: render inside <Suspense>. */
export async function ModuleSettingsList() {
  const [choices, t] = await Promise.all([getModuleChoices(), getTranslations()]);
  return (
    <ModuleSettings
      save={saveModuleSettings}
      items={choices.map(({ definition, enabled }) => {
        const { id, icon: Icon } = definition;
        return {
          moduleId: id,
          enabled,
          label: t(`${id}.name`),
          icon: <Icon />,
          settingsPath: "settingsPath" in definition ? definition.settingsPath : undefined,
        };
      })}
    />
  );
}
