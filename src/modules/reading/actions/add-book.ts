"use server";

import { randomUUID } from "node:crypto";

import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/core/auth/current-user";
import { defaultLocale, isLocale } from "@/core/i18n/locale";

import {
  findBookByIdentifiers,
  findSimilarBook,
  insertBook,
  isUniqueViolation,
} from "../data/books";
import { removeCover, uploadCover } from "../data/covers";
import { COVER_MAX_BYTES, type CoverType, coverPath, sniffCoverType } from "../domain/covers";
import { todayIsoDate } from "../domain/dates";
import { coverDownloadUrl, downloadCover } from "../integrations/cover-download";
import { BookProviderError, getBookProvider, parseBookQuery } from "../integrations";
import { type AddBookErrors, parseAddBookForm } from "./add-book-form";
import type { AddBookState, SearchBooksResult } from "./state";

const MAX_RESULTS = 12;
const LIBRARY_PATH = "/apps/reading";

const bookPath = (id: string, notice: "added" | "duplicate") =>
  `/apps/reading/books/${id}?notice=${notice}`;

/** "Añadir libro", step 1: searches the providers (server-only, cached). */
export async function searchBooks(input: string): Promise<SearchBooksResult> {
  await getCurrentUser();
  const query = typeof input === "string" ? parseBookQuery(input) : null;
  if (!query) {
    return { status: "invalid" };
  }
  const locale = await getLocale();
  try {
    const results = await getBookProvider().search({
      query,
      locale: isLocale(locale) ? locale : defaultLocale,
    });
    return { status: "ok", results: results.slice(0, MAX_RESULTS) };
  } catch (error) {
    if (error instanceof BookProviderError) {
      return { status: "unavailable" };
    }
    throw error;
  }
}

async function uploadedCover(data: FormData): Promise<{
  cover: { bytes: Uint8Array; type: CoverType } | null;
  error?: AddBookErrors["cover"];
}> {
  const file = data.get("cover");
  if (!(file instanceof File) || file.size === 0) {
    return { cover: null };
  }
  if (file.size > COVER_MAX_BYTES) {
    return { cover: null, error: "coverSize" };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffCoverType(bytes);
  return type ? { cover: { bytes, type } } : { cover: null, error: "coverType" };
}

/**
 * "Añadir libro", step 2: saves the reviewed book and opens its page. A book already in the library (same
 * Google Books id or ISBN) opens instead, with a notice; a manual book with the same title and author asks first.
 * The cover is copied to Storage; if that fails the book is saved without it.
 */
export async function addBook(_previous: AddBookState, data: FormData): Promise<AddBookState> {
  const user = await getCurrentUser();
  const parsed = parseAddBookForm(data, todayIsoDate());
  const upload = await uploadedCover(data);
  if (!parsed.ok || upload.error) {
    return {
      errors: {
        ...(parsed.ok ? {} : parsed.errors),
        ...(upload.error ? { cover: upload.error } : {}),
      },
      similar: null,
      failed: false,
    };
  }
  const { book, coverUrl, reading, confirmDuplicate } = parsed.value;

  const existing = await findBookByIdentifiers(user.id, book);
  if (existing) {
    redirect(bookPath(existing.id, "duplicate"));
  }
  if (book.source === "manual" && !confirmDuplicate) {
    const similar = await findSimilarBook(user.id, {
      title: book.title,
      firstAuthor: book.authors[0]!,
    });
    if (similar) {
      return {
        errors: {},
        similar: { title: similar.title, authors: similar.authors },
        failed: false,
      };
    }
  }

  const id = randomUUID();
  const cover = upload.cover ?? (coverUrl ? await downloadCover(coverDownloadUrl(coverUrl)) : null);
  let storedCover: string | null = null;
  if (cover) {
    const path = coverPath(user.id, id, randomUUID(), cover.type);
    try {
      await uploadCover(path, cover.bytes, cover.type);
      storedCover = path;
    } catch (cause) {
      console.error("Could not store a book cover; saving the book without it", cause);
    }
  }

  try {
    await insertBook(user.id, { id, book, coverPath: storedCover, reading });
  } catch (cause) {
    if (storedCover) {
      await removeCover(storedCover);
    }
    // Added twice at the same time (double click, two tabs): open the one that won.
    const winner = isUniqueViolation(cause) ? await findBookByIdentifiers(user.id, book) : null;
    if (!winner) {
      console.error("Could not add a book", cause);
      return { errors: {}, similar: null, failed: true };
    }
    redirect(bookPath(winner.id, "duplicate"));
  }
  // The library (possibly open behind the dialog) shows the new book on the way back.
  revalidatePath(LIBRARY_PATH);
  redirect(bookPath(id, "added"));
}
