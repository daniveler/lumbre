import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { loadCoreMessages } from "@/core/i18n/load-core-messages";
import { LOCALE_COOKIE, resolveLocale, TIME_ZONE } from "@/core/i18n/locale";
import { mergeMessages } from "@/core/i18n/merge-messages";

import { loadModuleMessages } from "./module-messages";

/**
 * next-intl request configuration (wired in next.config.ts). Lives in the registry because it merges the
 * messages of core and of every module. Reading the cookie makes every page render per request: fine for a
 * private, signed-in app (ADR 0008).
 */
export default getRequestConfig(async () => {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: headerList.get("accept-language"),
  });

  const [core, modules] = await Promise.all([loadCoreMessages(locale), loadModuleMessages(locale)]);

  return {
    locale,
    messages: mergeMessages(core, modules),
    timeZone: TIME_ZONE,
  };
});
