import { getTranslations } from "next-intl/server";

import { NavGroup } from "@/core/ui/shell/nav-group";

import { getEnabledModules } from "./enabled-modules";

/** Sidebar group with the user's apps. Reads the session and the database: render it inside <Suspense>. */
export async function ModuleNav() {
  const [modules, t] = await Promise.all([getEnabledModules(), getTranslations()]);
  if (modules.length === 0) {
    return null;
  }
  return (
    <NavGroup
      label={t("shell.nav.apps")}
      items={modules.map(({ id, basePath, icon: Icon }) => ({
        href: basePath,
        // Every module catalog has a `name` (checked in modules.test.ts).
        label: t(`${id}.name`),
        icon: <Icon />,
      }))}
    />
  );
}
