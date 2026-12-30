import type { Locale } from "@/core/i18n/locale";
import type coreMessages from "@/core/i18n/messages/es.json";
import type readingMessages from "@/modules/reading/i18n/es.json";

// Type-safe message keys and locales for next-intl. Spanish is the reference catalog; each module's catalog
// sits under its id, as `mergeMessages` builds it at runtime.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof coreMessages & { reading: typeof readingMessages };
  }
}
