import { cookies, headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { getRequestConfig } from "next-intl/server";

import { getSessionUser } from "@/core/auth/current-user";
import { loadCoreMessages } from "@/core/i18n/load-core-messages";
import { type Locale, LOCALE_COOKIE, resolveLocale, TIME_ZONE } from "@/core/i18n/locale";
import { mergeMessages } from "@/core/i18n/merge-messages";
import { getProfileSettings } from "@/core/settings/profile";

import { loadModuleMessages } from "./module-messages";

/**
 * next-intl request configuration (wired in next.config.ts). Lives in the registry because it merges the
 * messages of core and of every module.
 *
 * Language: the signed-in user's profile, so a change made on one device shows on the others at their next
 * page load; without a session (or if the profile cannot be read), the cookie, then the browser, then Spanish.
 * Reading the session and cookies makes every page render per request: fine for a private app (ADR 0008).
 */
export default getRequestConfig(async () => {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const locale =
    (await profileLocale()) ??
    resolveLocale({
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

async function profileLocale(): Promise<Locale | null> {
  try {
    const user = await getSessionUser();
    return user ? (await getProfileSettings(user.id)).locale : null;
  } catch (cause) {
    // Next.js interrupts prerenders by rejecting request-time work (`io()`): let its signals through.
    unstable_rethrow(cause);
    console.error("Could not read the profile language; using the cookie", cause);
    return null;
  }
}
