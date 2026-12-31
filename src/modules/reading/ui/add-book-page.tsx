import { addBook, searchBooks } from "../actions/add-book";
import { AddBook } from "./add-book/add-book";
import { AddBookDialog } from "./add-book/add-book-dialog";

/** `/apps/reading/add` opened directly (or reloaded): a page. */
export function AddBookPage() {
  return <AddBook searchBooks={searchBooks} addBook={addBook} />;
}

/** `/apps/reading/add` opened from the library: a dialog over it (intercepted route, T-044). */
export function AddBookDialogPage() {
  return <AddBookDialog searchBooks={searchBooks} addBook={addBook} />;
}
