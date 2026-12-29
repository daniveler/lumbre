/**
 * Supported locales (ADR 0008). Adding a language = adding it here plus its message files.
 * No locale prefix in URLs: the locale lives in a cookie mirrored from the user's profile.
 */
export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "es";

/** Cookie holding the active locale. Written when the user changes language (T-029/T-031). */
export const LOCALE_COOKIE = "lumbre-locale";

/** Time zone used to format dates on the server and the client alike. */
export const TIME_ZONE = "Europe/Madrid";

/** A language's name in that same language ("Español", "English"), as language pickers show it. */
export function languageName(locale: Locale): string {
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * Chooses the locale for a request: the cookie if valid, otherwise the best supported browser language
 * (`Accept-Language`, by quality), otherwise Spanish.
 */
export function resolveLocale(input: {
  cookie?: string | null;
  acceptLanguage?: string | null;
}): Locale {
  if (isLocale(input.cookie)) {
    return input.cookie;
  }
  for (const language of parseAcceptLanguage(input.acceptLanguage ?? "")) {
    const base = language.split("-", 1)[0]?.toLowerCase();
    if (isLocale(base)) {
      return base;
    }
  }
  return defaultLocale;
}

/** Language tags from an Accept-Language header, best first; drops q=0 and malformed entries. */
function parseAcceptLanguage(header: string): string[] {
  return header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const quality = qParam === undefined ? 1 : Number(qParam.slice(2));
      return { tag: tag.trim(), quality, index };
    })
    .filter(
      ({ tag, quality }) => tag !== "" && tag !== "*" && Number.isFinite(quality) && quality > 0,
    )
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map(({ tag }) => tag);
}
