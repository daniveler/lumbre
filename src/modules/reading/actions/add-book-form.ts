import {
  type Acquisition,
  acquisitions,
  type BookSource,
  bookSources,
  priorities,
  type Priority,
  RATING_MAX,
  RATING_MIN,
} from "../db/constants";
import { isIsoDate } from "../domain/dates";
import { toIsbn13 } from "../integrations/query";

/** What the user chose in "Estado" (step 2 of "Añadir libro"). */
export const addBookStatuses = ["pending", "reading", "read"] as const;
export type AddBookStatus = (typeof addBookStatuses)[number];

export type NewBook = {
  source: BookSource;
  googleBooksId: string | null;
  openLibraryId: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  isbn13: string | null;
  pageCount: number | null;
  publishedYear: number | null;
  language: string | null;
  publisher: string | null;
  genres: string[];
  synopsis: string | null;
  seriesName: string | null;
  /** `numeric(5,1)` as text, e.g. "2.5". */
  seriesNumber: string | null;
  acquisition: Acquisition;
  priority: Priority;
};

export type NewReading = {
  startedOn: string | null;
  endedOn: string | null;
  outcome: "finished" | null;
  rating: number | null;
};

export type AddBookInput = {
  book: NewBook;
  /** The provider's cover to copy to Storage, unless the user removed or replaced it. */
  coverUrl: string | null;
  reading: NewReading | null;
  /** The user saw the "you may already have this book" notice and wants it anyway. */
  confirmDuplicate: boolean;
};

export type AddBookField =
  | "title"
  | "authors"
  | "pageCount"
  | "publishedYear"
  | "seriesName"
  | "seriesNumber"
  | "acquisition"
  | "priority"
  | "status"
  | "startedOn"
  | "endedOn"
  | "rating"
  | "cover"
  /** Hidden fields that only a tampered form gets wrong. */
  | "form";

export type AddBookError =
  "required" | "invalid" | "tooLong" | "future" | "beforeStart" | "coverType" | "coverSize";

export type AddBookErrors = Partial<Record<AddBookField, AddBookError>>;

export const TITLE_MAX = 300;
const TEXT_MAX = 200;
const SYNOPSIS_MAX = 20_000;
const GENRES_MAX = 20;
const PAGES_MAX = 50_000;

class FieldError extends Error {
  constructor(readonly code: AddBookError) {
    super(code);
  }
}

/** Trimmed text with spaces collapsed, or `null` when empty. */
function text(data: FormData, name: string, max = TEXT_MAX): string | null {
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
function longText(data: FormData, name: string, max: number): string | null {
  const value = data.get(name);
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  if (value.length > max) {
    throw new FieldError("tooLong");
  }
  return value.trim();
}

function wholeNumber(data: FormData, name: string, min: number, max: number): number | null {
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

function oneOf<T extends string>(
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

function date(data: FormData, name: string, today: string): string | null {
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

function uniqueList(values: (string | null)[]): string[] {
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

function authorsOf(data: FormData): string[] {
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
function seriesNumberOf(data: FormData): string | null {
  const value = text(data, "seriesNumber")?.replace(",", ".");
  if (!value) {
    return null;
  }
  if (!/^\d{1,4}(\.\d)?$/.test(value) || Number(value) <= 0) {
    throw new FieldError("invalid");
  }
  return String(Number(value));
}

function coverUrlOf(data: FormData): string | null {
  const value = text(data, "coverUrl", 2000);
  if (value === null || data.get("removeCover") === "1") {
    return null;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new FieldError("invalid");
  }
  if (url.protocol !== "https:") {
    throw new FieldError("invalid");
  }
  return url.toString();
}

/**
 * Reads and checks step 2 of "Añadir libro" (docs/specs/reading.md). Pure: the Server Action adds the session's
 * user, the duplicate checks and the cover. `today` is the user's date (Europe/Madrid) for "not in the future".
 */
export function parseAddBookForm(
  data: FormData,
  today: string,
): { ok: true; value: AddBookInput } | { ok: false; errors: AddBookErrors } {
  const errors: AddBookErrors = {};
  function field<T>(name: AddBookField, read: () => T): T | undefined {
    try {
      return read();
    } catch (error) {
      if (error instanceof FieldError) {
        errors[name] ??= error.code;
        return undefined;
      }
      throw error;
    }
  }
  const hidden = <T>(read: () => T) => field("form", read);

  const source = hidden(() => oneOf(data, "source", bookSources, "manual"));
  const externalId = hidden(() => text(data, "externalId"));
  if (source && source !== "manual" && !externalId) {
    errors.form = "invalid";
  }
  const isbn13 = hidden(() => {
    const value = text(data, "isbn13");
    const isbn = value && toIsbn13(value);
    if (value && !isbn) {
      throw new FieldError("invalid");
    }
    return isbn || null;
  });
  const language = hidden(() => {
    const value = text(data, "language");
    if (value && !/^[a-z]{2}$/.test(value)) {
      throw new FieldError("invalid");
    }
    return value;
  });
  const genres = hidden(() => {
    const values = data
      .getAll("genre")
      .map((value) => (typeof value === "string" ? value.trim() : null));
    if (values.length > GENRES_MAX || values.some((value) => value && value.length > TEXT_MAX)) {
      throw new FieldError("invalid");
    }
    return uniqueList(values);
  });
  const subtitle = hidden(() => text(data, "subtitle", TITLE_MAX));
  const publisher = hidden(() => text(data, "publisher"));
  const synopsis = hidden(() => longText(data, "synopsis", SYNOPSIS_MAX));
  const coverUrl = hidden(() => coverUrlOf(data));

  const title = field("title", () => {
    const value = text(data, "title", TITLE_MAX);
    if (!value) {
      throw new FieldError("required");
    }
    return value;
  });
  const authors = field("authors", () => authorsOf(data));
  const pageCount = field("pageCount", () => wholeNumber(data, "pageCount", 1, PAGES_MAX));
  const publishedYear = field("publishedYear", () =>
    wholeNumber(data, "publishedYear", 1, Number(today.slice(0, 4)) + 1),
  );
  const seriesName = field("seriesName", () => text(data, "seriesName"));
  const seriesNumber = field("seriesNumber", () => seriesNumberOf(data));
  if (seriesNumber && !seriesName && !errors.seriesName) {
    errors.seriesName = "required";
  }
  const acquisition = field("acquisition", () =>
    oneOf(data, "acquisition", acquisitions, "bought"),
  );
  const priority = field("priority", () => oneOf(data, "priority", priorities, "medium"));
  const status = field("status", () => oneOf(data, "status", addBookStatuses, "pending"));

  let reading: NewReading | null = null;
  if (status === "reading") {
    const startedOn = field("startedOn", () => date(data, "startedOn", today));
    if (startedOn === null) {
      errors.startedOn = "required";
    }
    reading = { startedOn: startedOn ?? null, endedOn: null, outcome: null, rating: null };
  } else if (status === "read") {
    const startedOn = field("startedOn", () => date(data, "startedOn", today));
    const endedOn = field("endedOn", () => date(data, "endedOn", today));
    if (endedOn === null) {
      errors.endedOn = "required";
    } else if (endedOn && startedOn && endedOn < startedOn) {
      errors.endedOn = "beforeStart";
    }
    const rating = field("rating", () => wholeNumber(data, "rating", RATING_MIN, RATING_MAX));
    reading = {
      startedOn: startedOn ?? null,
      endedOn: endedOn ?? null,
      outcome: "finished",
      rating: rating ?? null,
    };
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      book: {
        source: source!,
        googleBooksId: source === "google_books" ? externalId! : null,
        openLibraryId: source === "open_library" ? externalId! : null,
        title: title!,
        subtitle: subtitle ?? null,
        authors: authors!,
        isbn13: isbn13 ?? null,
        pageCount: pageCount ?? null,
        publishedYear: publishedYear ?? null,
        language: language ?? null,
        publisher: publisher ?? null,
        genres: genres ?? [],
        synopsis: synopsis ?? null,
        seriesName: seriesName ?? null,
        seriesNumber: seriesNumber ?? null,
        acquisition: acquisition!,
        priority: priority!,
      },
      coverUrl: source === "manual" ? null : (coverUrl ?? null),
      reading,
      confirmDuplicate: data.get("confirmDuplicate") === "1",
    },
  };
}
