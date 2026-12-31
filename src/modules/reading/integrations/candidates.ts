import type { Locale } from "@/core/i18n/locale";

import type { BookCandidate } from "./book-provider";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  laquo: "«",
  raquo: "»",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  iexcl: "¡",
  iquest: "¿",
};

/** Provider descriptions come with some HTML (`<p>`, `<br>`, `<b>`): keep the text and the line breaks only. */
export function toPlainText(html: string | undefined): string | null {
  if (!html) {
    return null;
  }
  const text = html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*p\s*>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (match, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
      }
      if (entity.startsWith("#")) {
        return String.fromCodePoint(Number(entity.slice(1)));
      }
      return ENTITIES[entity.toLowerCase()] ?? match;
    })
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text || null;
}

/** "2017-09-20", "2017-09" or "2017" → 2017. */
export function yearOf(date: string | number | undefined): number | null {
  const match = /^\d{4}/.exec(String(date ?? ""));
  return match ? Number(match[0]) : null;
}

/** Providers use 0 for "unknown"; the database only takes positive page counts. */
export function positiveOrNull(value: number | undefined): number | null {
  return value && Number.isInteger(value) && value > 0 ? value : null;
}

/** Trimmed, non-empty, without repeats (ignoring case), in their first order. */
export function uniqueTexts(values: readonly (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const text = value?.trim();
    if (text && !seen.has(text.toLowerCase())) {
      seen.add(text.toLowerCase());
      result.push(text);
    }
  }
  return result;
}

/** Puts the editions in the user's language first, keeping the provider's order otherwise. */
export function preferLanguage(candidates: BookCandidate[], locale: Locale): BookCandidate[] {
  return [...candidates].sort(
    (a, b) => Number(b.language === locale) - Number(a.language === locale),
  );
}

/** Drops repeated books: same provider id, or same ISBN. */
export function withoutDuplicates(candidates: BookCandidate[]): BookCandidate[] {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const keys = [
      `id:${candidate.externalId}`,
      ...(candidate.isbn13 ? [`isbn:${candidate.isbn13}`] : []),
    ];
    if (keys.some((key) => seen.has(key))) {
      return false;
    }
    keys.forEach((key) => seen.add(key));
    return true;
  });
}
