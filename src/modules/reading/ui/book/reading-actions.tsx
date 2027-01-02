"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import {
  abandonOpenReading,
  finishOpenReading,
  keepReading,
  startReading,
} from "../../actions/readings";
import type { ReadingInput } from "../../actions/reading-forms";
import type { BookStatus } from "../../domain/status";
import { ReadingDialog } from "./reading-dialog";

/**
 * The reading actions of the book page header (F2): "Empezar a leer" for a new book; "Terminar" and "Abandonar"
 * while it is being read, plus "Sigo leyéndolo" when it shows as abandoned for lack of activity; "Volver a leer"
 * once its readings are over.
 */
export function ReadingActions({
  bookId,
  bookTitle,
  status,
  openReading,
  hasReadings,
}: {
  bookId: string;
  bookTitle: string;
  status: BookStatus;
  /** The reading in progress, so ending it keeps what it already has (its review). */
  openReading: ReadingInput | null;
  hasReadings: boolean;
}) {
  const t = useTranslations("reading.book.readings");
  if (openReading) {
    const stale = status === "abandoned";
    return (
      <>
        {stale && <KeepReadingButton bookId={bookId} />}
        <ReadingDialog
          kind="finish"
          bookTitle={bookTitle}
          reading={openReading}
          save={(data) => finishOpenReading(bookId, data)}
        >
          <Button size="lg" variant={stale ? "outline" : "default"}>
            {t("finish")}
          </Button>
        </ReadingDialog>
        <ReadingDialog
          kind="abandon"
          bookTitle={bookTitle}
          reading={openReading}
          save={(data) => abandonOpenReading(bookId, data)}
        >
          <Button size="lg" variant="outline">
            {t("abandon")}
          </Button>
        </ReadingDialog>
      </>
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

/** "Sigo leyéndolo": no form, it only records activity so the book is "Leyendo" again. */
function KeepReadingButton({ bookId }: { bookId: string }) {
  const t = useTranslations("reading.book");
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <>
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setFailed(!(await keepReading(bookId)).ok);
          })
        }
      >
        {pending ? t("saving") : t("readings.keepReading")}
      </Button>
      {failed && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {t("failed")}
        </p>
      )}
    </>
  );
}
