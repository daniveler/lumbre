import { addBook, searchBooks } from "../actions/add-book";
import { AddBook } from "./add-book/add-book";

/** `/apps/reading/add`. A page for now; T-044 also opens it as a dialog over the library. */
export function AddBookPage() {
  return <AddBook searchBooks={searchBooks} addBook={addBook} />;
}
