/** What the user typed in "Añadir libro", read as an ISBN when it is one (docs/specs/reading.md, T-043). */
export type BookQuery = { kind: "isbn"; isbn13: string } | { kind: "text"; text: string };

const MIN_TEXT_LENGTH = 2;
const MAX_TEXT_LENGTH = 200;

/** Trims and collapses whitespace; Unicode NFC so "ñ" typed two ways is the same text. */
function tidy(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** Tidied and lowercased: the form used to compare queries, e.g. for cache keys. */
export function normaliseText(text: string): string {
  return tidy(text).toLowerCase();
}

function isbn13CheckDigit(first12: string): number {
  const sum = [...first12].reduce(
    (total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 1 : 3),
    0,
  );
  return (10 - (sum % 10)) % 10;
}

function isValidIsbn10(isbn: string): boolean {
  const sum = [...isbn].reduce(
    (total, char, i) => total + (char === "X" ? 10 : Number(char)) * (10 - i),
    0,
  );
  return sum % 11 === 0;
}

/**
 * The ISBN-13 for an ISBN-10 or ISBN-13 written with or without hyphens or spaces, or `null` if it is not a valid
 * ISBN (wrong length or check digit).
 */
export function toIsbn13(input: string): string | null {
  const compact = input.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{13}$/.test(compact)) {
    return Number(compact[12]) === isbn13CheckDigit(compact.slice(0, 12)) ? compact : null;
  }
  if (/^\d{9}[\dX]$/.test(compact) && isValidIsbn10(compact)) {
    const first12 = `978${compact.slice(0, 9)}`;
    return `${first12}${isbn13CheckDigit(first12)}`;
  }
  return null;
}

/** Reads the search box: an ISBN, some text (2–200 characters, tidied) or `null` for nothing to search. */
export function parseBookQuery(input: string): BookQuery | null {
  const isbn13 = toIsbn13(input);
  if (isbn13) {
    return { kind: "isbn", isbn13 };
  }
  const text = tidy(input).slice(0, MAX_TEXT_LENGTH);
  return text.length >= MIN_TEXT_LENGTH ? { kind: "text", text } : null;
}
