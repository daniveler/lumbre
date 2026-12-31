import type { Acquisition, Priority } from "../db/constants";
import { acquisitions, priorities } from "../db/constants";
import { toIsbn13 } from "../integrations/query";
import {
  authorsOf,
  FieldError,
  type FieldErrorCode,
  GENRES_MAX,
  longText,
  oneOf,
  PAGES_MAX,
  seriesNumberOf,
  SYNOPSIS_MAX,
  text,
  TEXT_MAX,
  TITLE_MAX,
  uniqueList,
  wholeNumber,
} from "./form-fields";

type Parsed<Value, Field extends string> =
  { ok: true; value: Value } | { ok: false; errors: Partial<Record<Field, FieldErrorCode>> };

/** Runs field readers, collecting each field's first error. */
function collector<Field extends string>() {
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

export type BookDetails = {
  title: string;
  subtitle: string | null;
  authors: string[];
  seriesName: string | null;
  seriesNumber: string | null;
  pageCount: number | null;
  publishedYear: number | null;
  publisher: string | null;
  isbn13: string | null;
  genres: string[];
  acquisition: Acquisition;
  priority: Priority;
  synopsis: string | null;
};

export type BookDetailsField = keyof BookDetails;

/** "Editar datos" on the book page (T-045). `today` bounds the year. */
export function parseBookDetailsForm(
  data: FormData,
  today: string,
): Parsed<BookDetails, BookDetailsField> {
  const { errors, field, failed } = collector<BookDetailsField>();
  const title = field("title", () => {
    const value = text(data, "title", TITLE_MAX);
    if (!value) throw new FieldError("required");
    return value;
  });
  const subtitle = field("subtitle", () => text(data, "subtitle", TITLE_MAX));
  const authors = field("authors", () => authorsOf(data));
  const seriesName = field("seriesName", () => text(data, "seriesName"));
  const seriesNumber = field("seriesNumber", () => seriesNumberOf(data));
  if (seriesNumber && !seriesName && !errors.seriesName) errors.seriesName = "required";
  const pageCount = field("pageCount", () => wholeNumber(data, "pageCount", 1, PAGES_MAX));
  const publishedYear = field("publishedYear", () =>
    wholeNumber(data, "publishedYear", 1, Number(today.slice(0, 4)) + 1),
  );
  const publisher = field("publisher", () => text(data, "publisher"));
  const isbn13 = field("isbn13", () => {
    const value = text(data, "isbn13");
    const isbn = value && toIsbn13(value);
    if (value && !isbn) throw new FieldError("invalid");
    return isbn || null;
  });
  const genres = field("genres", () => {
    const raw = data.get("genres");
    const values = uniqueList(
      (typeof raw === "string" ? raw.split(",") : []).map(
        (genre) => genre.replace(/\s+/g, " ").trim() || null,
      ),
    );
    if (values.length > GENRES_MAX || values.some((genre) => genre.length > TEXT_MAX)) {
      throw new FieldError("invalid");
    }
    return values;
  });
  const acquisition = field("acquisition", () =>
    oneOf(data, "acquisition", acquisitions, "bought"),
  );
  const priority = field("priority", () => oneOf(data, "priority", priorities, "medium"));
  const synopsis = field("synopsis", () => longText(data, "synopsis", SYNOPSIS_MAX));

  if (failed()) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title: title!,
      subtitle: subtitle ?? null,
      authors: authors!,
      seriesName: seriesName ?? null,
      seriesNumber: seriesNumber ?? null,
      pageCount: pageCount ?? null,
      publishedYear: publishedYear ?? null,
      publisher: publisher ?? null,
      isbn13: isbn13 ?? null,
      genres: genres ?? [],
      acquisition: acquisition!,
      priority: priority!,
      synopsis: synopsis ?? null,
    },
  };
}

export const QUOTE_MAX = 5000;

export type QuoteInput = { text: string; page: number | null };

/** A quote: the text (line breaks kept) and an optional page. Encrypted when saved. */
export function parseQuoteForm(data: FormData): Parsed<QuoteInput, "text" | "page"> {
  const { errors, field, failed } = collector<"text" | "page">();
  const quote = field("text", () => {
    const value = longText(data, "text", QUOTE_MAX);
    if (!value) throw new FieldError("required");
    return value;
  });
  const page = field("page", () => wholeNumber(data, "page", 1, PAGES_MAX));
  if (failed()) return { ok: false, errors };
  return { ok: true, value: { text: quote!, page: page ?? null } };
}

export const NOTES_MAX = 100_000;

/** The book's notes (Markdown). Empty means no notes. Encrypted when saved. */
export function parseNotes(
  input: unknown,
): { ok: true; value: string | null } | { ok: false; error: FieldErrorCode } {
  if (typeof input !== "string") return { ok: false, error: "invalid" };
  if (input.length > NOTES_MAX) return { ok: false, error: "tooLong" };
  return { ok: true, value: input.trim() || null };
}
