"use server";

import { randomUUID } from "node:crypto";

import { redirect } from "next/navigation";

import { getCurrentUser } from "@/core/auth/current-user";

import {
  confirmBookSeries,
  type CoverChange,
  deleteBook,
  deleteQuote,
  insertQuote,
  updateBookDetails,
  updateNotes,
  updateQuote,
} from "../data/book-page";
import { removeCover, uploadCover } from "../data/covers";
import { coverPath } from "../domain/covers";
import { todayIsoDate } from "../domain/dates";
import {
  type BookDetailsField,
  parseBookDetailsForm,
  parseNotes,
  parseQuoteForm,
  parseSeriesForm,
  type SeriesInput,
} from "./book-forms";
import { type CoverUploadError, uploadedCover } from "./cover-upload";
import type { FieldErrorCode } from "./form-fields";
import { refreshReading } from "./refresh";
import type { BookFormResult } from "./state";

const LIBRARY_PATH = "/apps/reading";

const gone = { ok: false, failed: true } as const;

export type BookDetailsResult = BookFormResult<
  BookDetailsField | "cover",
  FieldErrorCode | CoverUploadError
>;

/**
 * "Editar datos" on the book page, the cover included: a new file replaces it (the old one is removed from
 * Storage once the book points at the new one), `removeCover` takes it away.
 */
export async function saveBookDetails(bookId: string, data: FormData): Promise<BookDetailsResult> {
  const user = await getCurrentUser();
  const parsed = parseBookDetailsForm(data, todayIsoDate());
  const upload = await uploadedCover(data);
  if (!parsed.ok || upload.error) {
    return {
      ok: false,
      errors: {
        ...(parsed.ok ? {} : parsed.errors),
        ...(upload.error ? { cover: upload.error } : {}),
      },
    };
  }
  let cover: CoverChange = { kind: "keep" };
  if (upload.cover) {
    const path = coverPath(user.id, bookId, randomUUID(), upload.cover.type);
    try {
      await uploadCover(path, upload.cover.bytes, upload.cover.type);
    } catch (cause) {
      console.error("Could not store a book cover", cause);
      return { ok: false, failed: true };
    }
    cover = { kind: "set", path };
  } else if (data.get("removeCover") === "1") {
    cover = { kind: "remove" };
  }

  const saved = await updateBookDetails(user.id, bookId, parsed.value, cover);
  if (!saved) {
    if (cover.kind === "set") {
      await removeCover(cover.path);
    }
    return gone;
  }
  if (cover.kind !== "keep" && saved.previousCover) {
    await removeCover(saved.previousCover);
  }
  refreshReading();
  return { ok: true };
}

/**
 * "¿Es el nº 2 de la saga Blackwater?" (T-048): "Sí" and "Corregir" send the series, "No es de una saga" sends
 * it blank. Either way the answer is kept and the question is not asked again.
 */
export async function confirmSeries(
  bookId: string,
  data: FormData,
): Promise<BookFormResult<keyof SeriesInput>> {
  const user = await getCurrentUser();
  const parsed = parseSeriesForm(data);
  if (!parsed.ok) return parsed;
  if (!(await confirmBookSeries(user.id, bookId, parsed.value))) return gone;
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
