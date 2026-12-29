import type { Locale } from "@/core/i18n/locale";
import type coreMessages from "@/core/i18n/messages/es.json";

// Type-safe message keys and locales for next-intl. Spanish is the reference catalog; module catalogs are
// added to `Messages` as modules are registered (T-030+).
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof coreMessages;
  }
}
