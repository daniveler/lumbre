/** A series suggested from a book's title: its name and the book's number in it ("2", "1.5"). */
export type DetectedSeries = { name: string; number: string };

/** A word in any letter case: `ci("vol")` matches "vol", "Vol" and "VOL". */
const ci = (word: string) =>
  word.replace(/\p{Ll}/gu, (letter) => `[${letter}${letter.toUpperCase()}]`);

/** Words that announce a number: "Vol. 2", "Tomo 4", "Parte 1", "#1"… */
const MARKER = `(?:${[
  "volumen",
  "volume",
  "vol\\.?",
  "tomo",
  "libro",
  "book",
  "parte",
  "part",
  "episodio",
  "episode",
  "nº",
  "no\\.",
]
  .map(ci)
  .join("|")}|#)`;
/** Arabic (one decimal allowed, as the series number column) or upper-case Roman. */
const NUMBER = String.raw`(\d{1,4}(?:[.,]\d)?|[IVXLCDM]+)`;
/** An omnibus ("Vol. 1-3") keeps its first number. */
const RANGE = String.raw`(?:\s*[-–]\s*(?:\d{1,4}|[IVXLCDM]+))?`;

const MARKED_NUMBER = new RegExp(`^${MARKER}\\s*${NUMBER}${RANGE}$`);
const NAMED_NUMBER = new RegExp(`^(.+?)[,:]?\\s+(${MARKER}\\s*)?${NUMBER}${RANGE}$`);
const TRAILING_PARENS = /^(.*?)\s*\(([^()]*)\)$/;
/** Sentence-like parts of a title: "Blackwater II. El Dique", "Dune: Libro 2", "Sandman - Tomo 4". */
const SEGMENTS = new RegExp(String.raw`(?<!\b(?:${ci("vol")}|${ci("no")}))[.:]\s+|\s+[-–—]\s+`);

const ROMAN = /^M{0,3}(?:C[MD]|D?C{0,3})(?:X[CL]|L?X{0,3})(?:I[XV]|V?I{0,3})$/;
const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function romanValue(numeral: string): number {
  let total = 0;
  for (let i = 0; i < numeral.length; i++) {
    const value = ROMAN_VALUES[numeral[i]!]!;
    const next = ROMAN_VALUES[numeral[i + 1] ?? ""] ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}

/**
 * The number as the series column stores it, or `null`. A number with no word before it ("Harry Potter 7",
 * "Blackwater II") is more likely part of the title, so it is kept small: up to 99, or Roman up to XX but not a
 * lone "X" ("Fahrenheit 451", "Malcolm X").
 */
function seriesNumber(token: string, bare: boolean): string | null {
  if (/^\d/.test(token)) {
    const value = Number(token.replace(",", "."));
    return value > 0 && !(bare && value > 99) ? String(value) : null;
  }
  if (!ROMAN.test(token)) {
    return null;
  }
  const value = romanValue(token);
  return bare && (value > 20 || token === "X") ? null : String(value);
}

const cleanName = (name: string) => name.trim().replace(/[\s,:;]+$/, "");

/** "Título (Saga, #2)", "Título (Saga 2)" or "Saga (II)" (the name is then the part before the brackets). */
function fromParens(outer: string, inner: string): DetectedSeries | null {
  const marked = inner.trim().match(new RegExp(`^(${MARKER}\\s*)?${NUMBER}${RANGE}$`));
  if (marked) {
    const name = cleanName(outer.split(SEGMENTS).at(-1) ?? "");
    const number = seriesNumber(marked[2]!, !marked[1]);
    return name && number ? { name, number } : null;
  }
  const named = inner.trim().match(NAMED_NUMBER);
  if (named) {
    const name = cleanName(named[1]!);
    const number = seriesNumber(named[3]!, !named[2]);
    return name && number ? { name, number } : null;
  }
  return null;
}

/**
 * Suggests the series of a book from its title (docs/specs/reading.md, "Series"): "Blackwater II. El Dique",
 * "La Lluvia. Blackwater VI", "El Archivo de las Tormentas (II)", "Watchmen. Parte 1", "Arena Blanca Vol. 1-3".
 * Only a suggestion: the user confirms or corrects it.
 */
export function detectSeries(title: string): DetectedSeries | null {
  let rest = title.trim().replace(/\.+$/, "");
  const parens = rest.match(TRAILING_PARENS);
  if (parens) {
    const found = fromParens(parens[1]!, parens[2]!);
    if (found) {
      return found;
    }
    rest = parens[1]!;
  }
  const segments = rest.split(SEGMENTS);
  for (const [index, segment] of segments.entries()) {
    const marked = segment.match(MARKED_NUMBER);
    if (marked) {
      // "Watchmen. Parte 1": the name is the part before.
      const name = cleanName(segments[index - 1] ?? "");
      const number = seriesNumber(marked[1]!, false);
      if (name && number) {
        return { name, number };
      }
      continue;
    }
    const named = segment.match(NAMED_NUMBER);
    if (named) {
      const name = cleanName(named[1]!);
      const number = seriesNumber(named[3]!, !named[2]);
      if (name && number) {
        return { name, number };
      }
    }
  }
  return null;
}

/**
 * What the book page asks about (T-048): nothing once the user has answered; otherwise the series stored
 * unconfirmed (an import), or else the one the title suggests.
 */
export function seriesSuggestion(book: {
  title: string;
  seriesName: string | null;
  seriesNumber: string | null;
  seriesConfirmed: boolean;
}): { name: string; number: string | null } | null {
  if (book.seriesConfirmed) {
    return null;
  }
  if (book.seriesName) {
    return { name: book.seriesName, number: book.seriesNumber };
  }
  return detectSeries(book.title);
}
