"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FormField } from "@/core/ui/form-field";

import type { BookDetails, BookDetailsField } from "../../actions/book-forms";
import { SYNOPSIS_MAX, TITLE_MAX } from "../../actions/form-fields";
import { type BookDetailsResult, saveBookDetails } from "../../actions/book";
import { CoverPicker } from "../add-book/cover-picker";
import { acquisitions, priorities } from "../../db/constants";
import { SelectField } from "../select-field";
import { TextareaField } from "./textarea-field";

/** "Datos": acquisition, priority, series and catalogue data, with "Editar datos" in a side panel. */
export function DetailsSection({
  id,
  bookId,
  cover,
  details,
}: {
  id: string;
  bookId: string;
  /** The cover's URL, if it has one. */
  cover: string | null;
  details: BookDetails;
}) {
  const t = useTranslations("reading.book.details");
  const tReading = useTranslations("reading");
  const [open, setOpen] = useState(false);
  const none = t("none");

  const rows: [string, string][] = [
    [tReading("add.form.acquisition"), tReading(`acquisition.${details.acquisition}`)],
    [tReading("add.form.priority"), tReading(`priority.${details.priority}`)],
    [
      tReading("add.form.series"),
      details.seriesName
        ? [details.seriesName, details.seriesNumber].filter(Boolean).join(" · ")
        : t("noSeries"),
    ],
    [tReading("add.form.pageCount"), details.pageCount?.toString() ?? none],
    [tReading("add.form.publishedYear"), details.publishedYear?.toString() ?? none],
    [t("publisher"), details.publisher ?? none],
    [t("genres"), details.genres.join(", ") || none],
    [t("isbn"), details.isbn13 ?? none],
  ];

  return (
    <aside
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex scroll-mt-28 flex-col gap-4 rounded-xl border bg-card p-5 lg:sticky lg:top-32"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {t("title")}
      </h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline">{t("edit")}</Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          closeLabel={t("close")}
          className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
        >
          <SheetHeader>
            <SheetTitle>{t("editTitle")}</SheetTitle>
            <SheetDescription className="sr-only">{details.title}</SheetDescription>
          </SheetHeader>
          <DetailsForm
            bookId={bookId}
            cover={cover}
            details={details}
            onDone={() => setOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </aside>
  );
}

function DetailsForm({
  bookId,
  cover,
  details,
  onDone,
}: {
  bookId: string;
  cover: string | null;
  details: BookDetails;
  onDone: () => void;
}) {
  const t = useTranslations("reading.book");
  const tForm = useTranslations("reading.add.form");
  const tReading = useTranslations("reading");
  const [result, setResult] = useState<BookDetailsResult | null>(null);
  const [pending, startTransition] = useTransition();
  const error = (field: BookDetailsField | "cover") => {
    const code = result && !result.ok && "errors" in result ? result.errors[field] : undefined;
    return code ? t(`errors.${code}`) : undefined;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const answer = await saveBookDetails(bookId, data);
      if (answer.ok) {
        onDone();
      } else {
        setResult(answer);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 px-4 pb-6">
      <div className="sm:w-44">
        <CoverPicker initialCover={cover} title={details.title} error={error("cover")} />
      </div>
      <FormField
        name="title"
        label={tForm("title")}
        defaultValue={details.title}
        maxLength={TITLE_MAX}
        required
        error={error("title")}
      />
      <FormField
        name="subtitle"
        label={t("details.subtitle")}
        defaultValue={details.subtitle ?? ""}
        maxLength={TITLE_MAX}
        error={error("subtitle")}
      />
      <FormField
        name="authors"
        label={tForm("authors")}
        defaultValue={details.authors.join(", ")}
        required
        hint={tForm("authorsHint")}
        error={error("authors")}
      />
      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <FormField
          name="seriesName"
          label={tForm("series")}
          defaultValue={details.seriesName ?? ""}
          error={error("seriesName")}
        />
        <FormField
          name="seriesNumber"
          label={tForm("seriesNumber")}
          inputMode="decimal"
          defaultValue={details.seriesNumber ?? ""}
          error={error("seriesNumber")}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          name="acquisition"
          label={tForm("acquisition")}
          defaultValue={details.acquisition}
          options={acquisitions.map((value) => ({
            value,
            label: tReading(`acquisition.${value}`),
          }))}
        />
        <SelectField
          name="priority"
          label={tForm("priority")}
          defaultValue={details.priority}
          options={priorities.map((value) => ({ value, label: tReading(`priority.${value}`) }))}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          name="pageCount"
          label={tForm("pageCount")}
          inputMode="numeric"
          defaultValue={details.pageCount ?? ""}
          error={error("pageCount")}
        />
        <FormField
          name="publishedYear"
          label={tForm("publishedYear")}
          inputMode="numeric"
          defaultValue={details.publishedYear ?? ""}
          error={error("publishedYear")}
        />
      </div>
      <FormField
        name="publisher"
        label={t("details.publisher")}
        defaultValue={details.publisher ?? ""}
        error={error("publisher")}
      />
      <FormField
        name="isbn13"
        label={t("details.isbn")}
        inputMode="numeric"
        defaultValue={details.isbn13 ?? ""}
        error={error("isbn13")}
      />
      <FormField
        name="genres"
        label={t("details.genres")}
        defaultValue={details.genres.join(", ")}
        hint={t("details.genresHint")}
        error={error("genres")}
      />
      <TextareaField
        name="synopsis"
        label={t("details.synopsis")}
        defaultValue={details.synopsis ?? ""}
        maxLength={SYNOPSIS_MAX}
        rows={6}
        error={error("synopsis")}
      />
      {result && !result.ok && "failed" in result && (
        <p role="alert" className="text-sm text-destructive">
          {t("failed")}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t pt-4">
        <Button type="button" variant="outline" disabled={pending} onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
      </div>
    </form>
  );
}
