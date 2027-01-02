"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormField } from "@/core/ui/form-field";

import type { ReadingField, ReadingFormKind, ReadingInput } from "../../actions/reading-forms";
import { REVIEW_MAX } from "../../actions/reading-forms";
import type { BookFormResult } from "../../actions/state";
import type { ReadingOutcome } from "../../db/constants";
import { todayIsoDate } from "../../domain/dates";
import { RatingInput } from "../add-book/rating-input";
import { TextareaField } from "./textarea-field";

type ReadingResult = BookFormResult<ReadingField>;

/**
 * The form behind every reading action of the book page, in a dialog: which fields it shows follows
 * `parseReadingForm` (the server validates the same way).
 */
export function ReadingDialog({
  kind,
  titleKey = kind,
  bookTitle,
  reading,
  outcome,
  save,
  children,
}: {
  kind: ReadingFormKind;
  /** "Volver a leer" is a `start` with its own title. */
  titleKey?: ReadingFormKind | "reread";
  bookTitle: string;
  /** The reading being edited. */
  reading?: ReadingInput;
  /** How the edited reading ended: only a finished one has stars. */
  outcome?: ReadingOutcome | null;
  save: (data: FormData) => Promise<ReadingResult>;
  /** The button that opens it. */
  children: ReactNode;
}) {
  const t = useTranslations("reading.book");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ReadingResult | null>(null);
  const [pending, startTransition] = useTransition();
  const today = todayIsoDate();
  const showStart = kind !== "finish" && kind !== "abandon";
  const showEnd = !showStart || kind === "past" || kind === "editEnded";
  const abandoned = kind === "abandon" || (kind === "editEnded" && outcome === "abandoned");
  const showStars =
    kind === "finish" || kind === "past" || (kind === "editEnded" && outcome === "finished");
  const showReview = kind !== "start";
  const error = (field: ReadingField) => {
    const code = result && !result.ok && "errors" in result ? result.errors[field] : undefined;
    return code ? t(`errors.${code}`) : undefined;
  };

  const onOpenChange = (value: boolean) => {
    if (pending) return;
    setOpen(value);
    setResult(null);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const answer = await save(data);
      if (answer.ok) {
        setOpen(false);
        setResult(null);
      } else {
        setResult(answer);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        closeLabel={t("details.close")}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{t(`readings.titles.${titleKey}`)}</DialogTitle>
          <DialogDescription>{bookTitle}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            {showStart && (
              <FormField
                name="startedOn"
                type="date"
                label={t("readings.startedOn")}
                max={today}
                defaultValue={reading ? (reading.startedOn ?? "") : today}
                required={kind === "start" || kind === "editOpen"}
                hint={
                  kind === "past" || kind === "editEnded" ? t("readings.startedOnHint") : undefined
                }
                error={error("startedOn")}
                className="h-10"
              />
            )}
            {showEnd && (
              <FormField
                name="endedOn"
                type="date"
                label={abandoned ? t("readings.abandonedOn") : t("readings.endedOn")}
                max={today}
                defaultValue={reading?.endedOn ?? today}
                required
                error={error("endedOn")}
                className="h-10"
              />
            )}
          </div>
          {kind === "abandon" && (
            <p className="-mt-2 text-sm text-muted-foreground">{t("readings.abandonHint")}</p>
          )}
          {showStars && (
            <RatingInput defaultValue={reading?.rating ?? null} error={error("rating")} />
          )}
          {showReview && (
            <TextareaField
              name="review"
              label={t("readings.review")}
              hint={t("readings.reviewHint")}
              defaultValue={reading?.review ?? ""}
              maxLength={REVIEW_MAX}
              rows={5}
              error={error("review")}
            />
          )}
          {result && !result.ok && "failed" in result && (
            <p role="alert" className="text-sm text-destructive">
              {t("failed")}
            </p>
          )}
          <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
