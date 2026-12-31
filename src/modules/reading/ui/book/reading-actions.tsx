"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

import { finishOpenReading, startReading } from "../../actions/readings";
import { ReadingDialog } from "./reading-dialog";

/**
 * The reading actions of the book page header (F2): "Empezar a leer" for a new book, "Terminar" while it is
 * being read, "Volver a leer" once its readings are over. "Abandonar" joins them in T-047.
 */
export function ReadingActions({
  bookId,
  bookTitle,
  hasOpenReading,
  hasReadings,
}: {
  bookId: string;
  bookTitle: string;
  hasOpenReading: boolean;
  hasReadings: boolean;
}) {
  const t = useTranslations("reading.book.readings");
  if (hasOpenReading) {
    return (
      <ReadingDialog
        kind="finish"
        bookTitle={bookTitle}
        save={(data) => finishOpenReading(bookId, data)}
      >
        <Button size="lg">{t("finish")}</Button>
      </ReadingDialog>
    );
  }
  return (
    <ReadingDialog
      kind="start"
      titleKey={hasReadings ? "reread" : "start"}
      bookTitle={bookTitle}
      save={(data) => startReading(bookId, data)}
    >
      <Button size="lg">{hasReadings ? t("reread") : t("start")}</Button>
    </ReadingDialog>
  );
}
