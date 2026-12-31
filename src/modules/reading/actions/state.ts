import type { BookCandidate } from "../integrations/book-provider";
import type { AddBookErrors } from "./add-book-form";
import type { FieldErrorCode } from "./form-fields";

/** What `searchBooks` answers ("Añadir libro", step 1). */
export type SearchBooksResult =
  | { status: "ok"; results: BookCandidate[] }
  /** Every provider failed: "try again", not "no results". */
  | { status: "unavailable" }
  /** Nothing to search (too short). */
  | { status: "invalid" };

/** What `addBook` returns to the form when it does not redirect to the book. */
export type AddBookState = {
  errors: AddBookErrors;
  /** A book with the same title and author is already there (manual books): ask before adding it. */
  similar: { title: string; authors: string[] } | null;
  /** Saving failed for a reason the user cannot fix (try again). */
  failed: boolean;
};

export const initialAddBookState: AddBookState = { errors: {}, similar: null, failed: false };

/** What the book page's forms (T-045) get back: saved, or the code to show under each field. */
export type BookFormResult<Field extends string, Code extends string = FieldErrorCode> =
  | { ok: true }
  | { ok: false; errors: Partial<Record<Field, Code>> }
  /** The book (or quote) is gone, e.g. deleted in another tab, or saving failed: reload and try again. */
  | { ok: false; failed: true };
