"use server";

import { getCurrentUser } from "@/core/auth/current-user";

import {
  deleteReading,
  findOpenReading,
  endReading,
  findReading,
  insertReading,
  markStillReading,
  updateReading,
} from "../data/readings";
import type { ReadingOutcome } from "../db/constants";
import { todayIsoDate } from "../domain/dates";
import { parseReadingForm, type ReadingField } from "./reading-forms";
import { refreshReading } from "./refresh";
import type { BookFormResult } from "./state";

type ReadingResult = BookFormResult<ReadingField>;

const gone = { ok: false, failed: true } as const;

/** "Empezar a leer" / "Volver a leer": opens a reading. Refused while one is open (another tab). */
export async function startReading(bookId: string, data: FormData): Promise<ReadingResult> {
  const user = await getCurrentUser();
  const parsed = parseReadingForm(data, todayIsoDate(), "start");
  if (!parsed.ok) return parsed;
  if ((await insertReading(user.id, bookId, parsed.value)) !== "ok") return gone;
  refreshReading();
  return { ok: true };
}

/** "Terminar": ends the book's open reading as finished, with optional stars and review. */
export async function finishOpenReading(bookId: string, data: FormData): Promise<ReadingResult> {
  return endOpenReading(bookId, data, "finished");
}

/** "Abandonar": ends the book's open reading as abandoned (no stars), with an optional review. */
export async function abandonOpenReading(bookId: string, data: FormData): Promise<ReadingResult> {
  return endOpenReading(bookId, data, "abandoned");
}

async function endOpenReading(
  bookId: string,
  data: FormData,
  outcome: ReadingOutcome,
): Promise<ReadingResult> {
  const user = await getCurrentUser();
  const open = await findOpenReading(user.id, bookId);
  if (!open) return gone;
  const kind = outcome === "finished" ? "finish" : "abandon";
  const parsed = parseReadingForm(data, todayIsoDate(), kind, open);
  if (!parsed.ok) return parsed;
  if (!(await endReading(user.id, open.id, outcome, parsed.value))) return gone;
  refreshReading();
  return { ok: true };
}

/** "Sigo leyéndolo": a book shown as abandoned for lack of activity goes back to being read. */
export async function keepReading(bookId: string): Promise<BookFormResult<never>> {
  const user = await getCurrentUser();
  if (!(await markStillReading(user.id, bookId))) return gone;
  refreshReading();
  return { ok: true };
}

/** "Añadir una lectura anterior": a finished reading from the past (a re-read, or one before using Lumbre). */
export async function addPastReading(bookId: string, data: FormData): Promise<ReadingResult> {
  const user = await getCurrentUser();
  const parsed = parseReadingForm(data, todayIsoDate(), "past");
  if (!parsed.ok) return parsed;
  if ((await insertReading(user.id, bookId, parsed.value)) !== "ok") return gone;
  refreshReading();
  return { ok: true };
}

/** Edits a reading: an open one's start and review; an ended one's dates, review and (finished) stars. */
export async function editReading(readingId: string, data: FormData): Promise<ReadingResult> {
  const user = await getCurrentUser();
  const reading = await findReading(user.id, readingId);
  if (!reading) return gone;
  const parsed = parseReadingForm(
    data,
    todayIsoDate(),
    reading.endedOn === null ? "editOpen" : "editEnded",
    reading,
  );
  if (!parsed.ok) return parsed;
  if (!(await updateReading(user.id, reading, parsed.value))) return gone;
  refreshReading();
  return { ok: true };
}

/** Deletes a reading (its dates, stars and review). */
export async function removeReading(readingId: string): Promise<BookFormResult<never>> {
  const user = await getCurrentUser();
  if (!(await deleteReading(user.id, readingId))) return gone;
  refreshReading();
  return { ok: true };
}
