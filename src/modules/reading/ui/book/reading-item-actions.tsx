"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { addPastReading, editReading, removeReading } from "../../actions/readings";
import type { BookReading } from "../../data/book-page";
import { ReadingDialog } from "./reading-dialog";

/** "Editar la lectura" and "Borrar la lectura" (with confirmation) on a reading of the timeline. */
export function ReadingItemActions({
  reading,
  bookTitle,
}: {
  reading: BookReading;
  bookTitle: string;
}) {
  const t = useTranslations("reading.book");
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () => {
    setFailed(false);
    startTransition(async () => {
      const result = await removeReading(reading.id);
      if (result.ok) {
        setConfirming(false);
      } else {
        setFailed(true);
      }
    });
  };

  return (
    <div className="flex shrink-0 gap-1">
      <ReadingDialog
        kind={reading.endedOn === null ? "editOpen" : "editEnded"}
        bookTitle={bookTitle}
        reading={reading}
        outcome={reading.outcome}
        save={(data) => editReading(reading.id, data)}
      >
        <Button variant="ghost" size="icon-sm" aria-label={t("readings.edit")}>
          <PencilIcon />
        </Button>
      </ReadingDialog>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("readings.delete")}
        onClick={() => setConfirming(true)}
      >
        <Trash2Icon />
      </Button>
      <AlertDialog open={confirming} onOpenChange={(value) => !pending && setConfirming(value)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("readings.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("readings.deleteDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              {t("failed")}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t("cancel")}</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {t("delete.confirm")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** "Añadir una lectura anterior": a finished reading from before (a re-read, or before Lumbre). */
export function AddPastReading({ bookId, bookTitle }: { bookId: string; bookTitle: string }) {
  const t = useTranslations("reading.book.readings");
  return (
    <ReadingDialog kind="past" bookTitle={bookTitle} save={(data) => addPastReading(bookId, data)}>
      <Button variant="outline" size="sm">
        {t("addPast")}
      </Button>
    </ReadingDialog>
  );
}
