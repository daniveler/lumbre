"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/core/auth/current-user";

import {
  deleteBook,
  deleteQuote,
  insertQuote,
  updateBookDetails,
  updateNotes,
  updateQuote,
} from "../data/book-page";
import { removeCover } from "../data/covers";
import { todayIsoDate } from "../domain/dates";
import {
  type BookDetailsField,
  parseBookDetailsForm,
  parseNotes,
  parseQuoteForm,
} from "./book-forms";
import type { BookFormResult } from "./state";

const LIBRARY_PATH = "/apps/reading";

/** Every Reading page shows book data (library, book pages, the add dialog over the library). */
function refreshReading() {
  revalidatePath("/(shell)/apps/reading", "layout");
}

const gone = { ok: false, failed: true } as const;

/** "Editar datos" on the book page. */
export async function saveBookDetails(
  bookId: string,
  data: FormData,
): Promise<BookFormResult<BookDetailsField>> {
  const user = await getCurrentUser();
  const parsed = parseBookDetailsForm(data, todayIsoDate());
  if (!parsed.ok) {
    return parsed;
  }
  if (!(await updateBookDetails(user.id, bookId, parsed.value))) {
    return gone;
  }
  refreshReading();
  return { ok: true };
}

/** The book's notes (Markdown, encrypted). */
export async function saveNotes(bookId: string, notes: string): Promise<BookFormResult<"notes">> {
  const user = await getCurrentUser();
  const parsed = parseNotes(notes);
  if (!parsed.ok) {
    return { ok: false, errors: { notes: parsed.error } };
  }
  if (!(await updateNotes(user.id, bookId, parsed.value))) {
    return gone;
  }
  refreshReading();
  return { ok: true };
}

/** Adds a quote (encrypted) to the book. */
export async function addQuote(
  bookId: string,
  data: FormData,
): Promise<BookFormResult<"text" | "page">> {
  const user = await getCurrentUser();
  const parsed = parseQuoteForm(data);
  if (!parsed.ok) {
    return parsed;
  }
  if (!(await insertQuote(user.id, bookId, parsed.value))) {
    return gone;
  }
  refreshReading();
  return { ok: true };
}

/** Edits one of the user's quotes. */
export async function editQuote(
  quoteId: string,
  data: FormData,
): Promise<BookFormResult<"text" | "page">> {
  const user = await getCurrentUser();
  const parsed = parseQuoteForm(data);
  if (!parsed.ok) {
    return parsed;
  }
  if (!(await updateQuote(user.id, quoteId, parsed.value))) {
    return gone;
  }
  refreshReading();
  return { ok: true };
}

/** Deletes one of the user's quotes. */
export async function removeQuote(quoteId: string): Promise<BookFormResult<never>> {
  const user = await getCurrentUser();
  if (!(await deleteQuote(user.id, quoteId))) {
    return gone;
  }
  refreshReading();
  return { ok: true };
}

/** Deletes the book with its readings, quotes and cover, then goes back to the library. */
export async function removeBook(bookId: string): Promise<BookFormResult<never>> {
  const user = await getCurrentUser();
  const deleted = await deleteBook(user.id, bookId);
  if (!deleted) {
    return gone;
  }
  if (deleted.coverPath) {
    await removeCover(deleted.coverPath);
  }
  refreshReading();
  redirect(LIBRARY_PATH);
}
