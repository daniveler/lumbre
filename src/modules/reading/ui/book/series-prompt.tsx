"use client";

import { LibraryIcon } from "lucide-react";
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

import { confirmSeries } from "../../actions/book";
import type { SeriesInput } from "../../actions/book-forms";
import type { BookFormResult } from "../../actions/state";

type Suggestion = { name: string; number: string | null };
type SeriesResult = BookFormResult<keyof SeriesInput>;

const seriesForm = (name: string, number: string) => {
  const data = new FormData();
  data.set("seriesName", name);
  data.set("seriesNumber", number);
  return data;
};

/**
 * "¿Es el nº 2 de la saga «Blackwater»?" (T-048), under the book header while the series is unconfirmed: "Sí"
 * saves the suggestion, "Corregir" opens it in a small form, "No es de una saga" saves that there is none.
 */
export function SeriesPrompt({
  bookId,
  bookTitle,
  suggestion,
}: {
  bookId: string;
  bookTitle: string;
  suggestion: Suggestion;
}) {
  const t = useTranslations("reading.book");
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const answer = (data: FormData) =>
    startTransition(async () => {
      setFailed(!(await confirmSeries(bookId, data)).ok);
    });

  return (
    <div
      role="group"
      aria-label={t("seriesPrompt.label")}
      className="flex flex-col gap-3 rounded-lg border border-dashed px-4 py-3 sm:flex-row sm:items-center"
    >
      <p className="flex flex-1 items-center gap-2 text-sm">
        <LibraryIcon aria-hidden="true" className="size-4 shrink-0 text-primary" />
        {suggestion.number
          ? t("seriesPrompt.question", { name: suggestion.name, number: suggestion.number })
          : t("seriesPrompt.questionNoNumber", { name: suggestion.name })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() => answer(seriesForm(suggestion.name, suggestion.number ?? ""))}
        >
          {t("seriesPrompt.yes")}
        </Button>
        <CorrectSeriesDialog bookId={bookId} bookTitle={bookTitle} suggestion={suggestion}>
          <Button size="sm" variant="outline" disabled={pending}>
            {t("seriesPrompt.correct")}
          </Button>
        </CorrectSeriesDialog>
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => answer(seriesForm("", ""))}
        >
          {t("seriesPrompt.no")}
        </Button>
      </div>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("failed")}
        </p>
      )}
    </div>
  );
}

function CorrectSeriesDialog({
  bookId,
  bookTitle,
  suggestion,
  children,
}: {
  bookId: string;
  bookTitle: string;
  suggestion: Suggestion;
  children: ReactNode;
}) {
  const t = useTranslations("reading");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<SeriesResult | null>(null);
  const [pending, startTransition] = useTransition();
  const error = (field: keyof SeriesInput) => {
    const code = result && !result.ok && "errors" in result ? result.errors[field] : undefined;
    return code ? t(`book.errors.${code}`) : undefined;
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
      const answer = await confirmSeries(bookId, data);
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
      <DialogContent closeLabel={t("book.details.close")} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("book.seriesPrompt.title")}</DialogTitle>
          <DialogDescription>{bookTitle}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <FormField
              name="seriesName"
              label={t("add.form.series")}
              defaultValue={suggestion.name}
              error={error("seriesName")}
              className="h-10"
            />
            <FormField
              name="seriesNumber"
              label={t("add.form.seriesNumber")}
              inputMode="decimal"
              defaultValue={suggestion.number ?? ""}
              error={error("seriesNumber")}
              className="h-10"
            />
          </div>
          <p className="-mt-2 text-sm text-muted-foreground">{t("book.seriesPrompt.hint")}</p>
          {result && !result.ok && "failed" in result && (
            <p role="alert" className="text-sm text-destructive">
              {t("book.failed")}
            </p>
          )}
          <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              {t("book.cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? t("book.saving") : t("book.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
