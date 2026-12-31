import type { BookCandidate } from "../integrations/book-provider";
import type { AddBookErrors } from "./add-book-form";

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
