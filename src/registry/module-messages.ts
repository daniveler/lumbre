import type { Locale } from "@/core/i18n/locale";
import type { Messages, ModuleMessages } from "@/core/i18n/merge-messages";

type ModuleMessagesLoader = {
  moduleId: string;
  load: (locale: Locale) => Promise<Messages>;
};

/**
 * Message catalogs of every installed module (`src/modules/<id>/i18n/{es,en}.json`). The registry is the only
 * place that knows the modules; core never imports them (ADR 0006). Modules are added here in T-030+.
 */
const moduleMessageLoaders: readonly ModuleMessagesLoader[] = [];

export async function loadModuleMessages(locale: Locale): Promise<ModuleMessages[]> {
  return Promise.all(
    moduleMessageLoaders.map(async ({ moduleId, load }) => ({
      moduleId,
      messages: await load(locale),
    })),
  );
}
