import type { Locale } from "@/core/i18n/locale";
import type { ModuleMessages } from "@/core/i18n/merge-messages";

import { installedModules } from "./modules";

/**
 * Message catalogs of every installed module, namespaced by module id when merged with core's (ADR 0008).
 * The registry is the only place that knows the modules; core never imports them (ADR 0006).
 */
export async function loadModuleMessages(locale: Locale): Promise<ModuleMessages[]> {
  return Promise.all(
    installedModules.map(async ({ id, messages }) => ({
      moduleId: id,
      messages: (await messages[locale]()).default,
    })),
  );
}
