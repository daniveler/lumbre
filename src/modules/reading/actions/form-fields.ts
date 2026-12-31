import { isIsoDate } from "../domain/dates";

/**
 * Readers for book forms ("Añadir libro", "Editar datos"): each returns the tidied value or throws a
 * `FieldError` with the code shown under the field. Pure, shared by the parsers and their tests.
 */

export const TITLE_MAX = 300;
export const TEXT_MAX = 200;
export const SYNOPSIS_MAX = 20_000;
export const GENRES_MAX = 20;
export const PAGES_MAX = 50_000;

/** What a field can get wrong; translated under `reading.add.form.errors`. */
export type FieldErrorCode = "required" | "invalid" | "tooLong" | "future" | "beforeStart";

export class FieldError extends Error {
  constructor(readonly code: FieldErrorCode) {
    super(code);
  }
}

/** Trimmed text with spaces collapsed, or `null` when empty. */
export function text(data: FormData, name: string, max = TEXT_MAX): string | null {
  const value = data.get(name);
  if (typeof value !== "string") {
    return null;
  }
  const tidy = value.replace(/\s+/g, " ").trim();
  if (tidy.length > max) {
    throw new FieldError("tooLong");
  }
  return tidy || null;
}

/** Like `text` but keeps line breaks (synopsis). */
export function longText(data: FormData, name: string, max: number): string | null {
  const value = data.get(name);
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  if (value.length > max) {
    throw new FieldError("tooLong");
  }
  return value.trim();
}

export function wholeNumber(data: FormData, name: string, min: number, max: number): number | null {
  const value = text(data, name);
  if (value === null) {
    return null;
  }
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < min || number > max) {
    throw new FieldError("invalid");
  }
  return number;
}

export function oneOf<T extends string>(
  data: FormData,
  name: string,
  values: readonly T[],
  fallback: T,
): T {
  const value = text(data, name) ?? fallback;
  if (!values.includes(value as T)) {
    throw new FieldError("invalid");
  }
  return value as T;
}

export function date(data: FormData, name: string, today: string): string | null {
  const value = text(data, name);
  if (value === null) {
    return null;
  }
  if (!isIsoDate(value)) {
    throw new FieldError("invalid");
  }
  if (value > today) {
    throw new FieldError("future");
  }
  return value;
}

export function uniqueList(values: (string | null)[]): string[] {
  const seen = new Set<string>();
  return values.filter((value): value is string => {
    const key = value?.toLowerCase();
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function authorsOf(data: FormData): string[] {
  const raw = data.get("authors");
  const parts = typeof raw === "string" ? raw.split(",") : [];
  const authors = uniqueList(parts.map((part) => part.replace(/\s+/g, " ").trim() || null));
  if (authors.some((author) => author.length > TEXT_MAX)) {
    throw new FieldError("tooLong");
  }
  if (authors.length === 0) {
    throw new FieldError("required");
  }
  return authors;
}

/** "2", "2.5" or "2,5" → "2.5"; at most one decimal, like `numeric(5,1)`. */
export function seriesNumberOf(data: FormData): string | null {
  const value = text(data, "seriesNumber")?.replace(",", ".");
  if (!value) {
    return null;
  }
  if (!/^\d{1,4}(\.\d)?$/.test(value) || Number(value) <= 0) {
    throw new FieldError("invalid");
  }
  return String(Number(value));
}

export type Parsed<Value, Field extends string> =
  { ok: true; value: Value } | { ok: false; errors: Partial<Record<Field, FieldErrorCode>> };

/** Runs field readers, collecting each field's first error. */
export function collector<Field extends string>() {
  const errors: Partial<Record<Field, FieldErrorCode>> = {};
  const field = <T>(name: Field, read: () => T): T | undefined => {
    try {
      return read();
    } catch (error) {
      if (error instanceof FieldError) {
        errors[name] ??= error.code;
        return undefined;
      }
      throw error;
    }
  };
  return { errors, field, failed: () => Object.keys(errors).length > 0 };
}
