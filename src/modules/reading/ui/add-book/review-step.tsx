"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useActionState, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/core/ui/form-field";

import type { AddBookField, AddBookStatus } from "../../actions/add-book-form";
import { addBookStatuses, TITLE_MAX } from "../../actions/add-book-form";
import { type AddBookState, initialAddBookState } from "../../actions/state";
import { acquisitions, priorities } from "../../db/constants";
import { todayIsoDate } from "../../domain/dates";
import { detectSeries } from "../../domain/series";
import type { BookCandidate } from "../../integrations/book-provider";
import { SelectField } from "../select-field";
import { CoverPicker } from "./cover-picker";
import { RatingInput } from "./rating-input";

type AddBookAction = (state: AddBookState, data: FormData) => Promise<AddBookState>;

/**
 * Step 2 of "Añadir libro" (A2): the chosen result, or an empty form for a manual book, to review and complete.
 * Submitted by hand (not `<form action>`) so React does not reset the fields, the picked cover included, when
 * the server answers with errors.
 */
export function ReviewStep({
  candidate,
  addBook,
  onBack,
}: {
  candidate: BookCandidate | null;
  addBook: AddBookAction;
  onBack: () => void;
}) {
  const t = useTranslations("reading.add.form");
  const tReading = useTranslations("reading");
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(addBook, initialAddBookState);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<AddBookStatus>("pending");
  const [title, setTitle] = useState(candidate?.title ?? "");
  // The series follows the title ("Blackwater II" → Blackwater, 2) until the user types in it (T-048).
  const [series, setSeries] = useState<{ name: string; number: string } | null>(null);
  const detected = series ? null : detectSeries(title);
  const seriesName = series?.name ?? detected?.name ?? "";
  const seriesNumber = series?.number ?? detected?.number ?? "";
  const today = todayIsoDate();
  const error = (field: AddBookField) => {
    const code = state.errors[field];
    return code ? t(`errors.${code}`) : undefined;
  };

  const submit = (confirmDuplicate: boolean) => {
    if (!form.current) {
      return;
    }
    const data = new FormData(form.current);
    if (confirmDuplicate) {
      data.set("confirmDuplicate", "1");
    }
    startTransition(() => formAction(data));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(false);
  };

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="source" value={candidate?.source ?? "manual"} />
      {candidate && (
        <>
          <input type="hidden" name="externalId" value={candidate.externalId} />
          {candidate.subtitle && <input type="hidden" name="subtitle" value={candidate.subtitle} />}
          {candidate.isbn13 && <input type="hidden" name="isbn13" value={candidate.isbn13} />}
          {candidate.language && <input type="hidden" name="language" value={candidate.language} />}
          {candidate.publisher && (
            <input type="hidden" name="publisher" value={candidate.publisher} />
          )}
          {candidate.synopsis && <input type="hidden" name="synopsis" value={candidate.synopsis} />}
          {candidate.genres.map((genre) => (
            <input key={genre} type="hidden" name="genre" value={genre} />
          ))}
        </>
      )}

      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="sm:w-44 sm:shrink-0">
          <CoverPicker
            initialCover={candidate?.coverUrl ?? null}
            submitsUrl
            title={title}
            error={error("cover")}
          />
        </div>

        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              name="title"
              label={t("title")}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={TITLE_MAX}
              required
              autoFocus
              error={error("title")}
              className="h-10"
            />
          </div>
          <div className="sm:col-span-2">
            <FormField
              name="authors"
              label={t("authors")}
              defaultValue={candidate?.authors.join(", ")}
              required
              hint={t("authorsHint")}
              error={error("authors")}
              className="h-10"
            />
          </div>
          <div className="grid grid-cols-[1fr_5rem] gap-3 sm:col-span-2">
            <FormField
              name="seriesName"
              label={t("series")}
              value={seriesName}
              onChange={(event) => setSeries({ name: event.target.value, number: seriesNumber })}
              hint={detected ? t("seriesDetected") : undefined}
              error={error("seriesName")}
              className="h-10"
            />
            <FormField
              name="seriesNumber"
              label={t("seriesNumber")}
              inputMode="decimal"
              value={seriesNumber}
              onChange={(event) => setSeries({ name: seriesName, number: event.target.value })}
              error={error("seriesNumber")}
              className="h-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <FormField
              name="pageCount"
              label={t("pageCount")}
              inputMode="numeric"
              defaultValue={candidate?.pageCount ?? undefined}
              error={error("pageCount")}
              className="h-10"
            />
            <FormField
              name="publishedYear"
              label={t("publishedYear")}
              inputMode="numeric"
              defaultValue={candidate?.publishedYear ?? undefined}
              error={error("publishedYear")}
              className="h-10"
            />
          </div>
          <SelectField
            name="acquisition"
            label={t("acquisition")}
            defaultValue="bought"
            options={acquisitions.map((value) => ({
              value,
              label: tReading(`acquisition.${value}`),
            }))}
            error={error("acquisition")}
          />
          <SelectField
            name="priority"
            label={t("priority")}
            defaultValue="medium"
            options={priorities.map((value) => ({ value, label: tReading(`priority.${value}`) }))}
            error={error("priority")}
          />
          <SelectField
            name="status"
            label={t("status")}
            value={status}
            onChange={(event) => setStatus(event.target.value as AddBookStatus)}
            options={addBookStatuses.map((value) => ({ value, label: t(`statuses.${value}`) }))}
            error={error("status")}
            className="sm:col-span-2"
          />
          {status !== "pending" && (
            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <FormField
                key={`startedOn-${status}`}
                name="startedOn"
                type="date"
                label={t("startedOn")}
                max={today}
                defaultValue={status === "reading" ? today : undefined}
                required={status === "reading"}
                error={error("startedOn")}
                className="h-10"
              />
              {status === "read" && (
                <FormField
                  name="endedOn"
                  type="date"
                  label={t("endedOn")}
                  max={today}
                  defaultValue={today}
                  required
                  error={error("endedOn")}
                  className="h-10"
                />
              )}
            </div>
          )}
          {status === "read" && (
            <div className="sm:col-span-2">
              <RatingInput error={error("rating")} />
            </div>
          )}
        </div>
      </div>

      {state.similar && (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border p-4 text-sm">
          <p>
            {t("similar", {
              title: state.similar.title,
              authors: state.similar.authors.join(", "),
            })}
          </p>
          <Button type="button" variant="outline" disabled={pending} onClick={() => submit(true)}>
            {t("addAnyway")}
          </Button>
        </div>
      )}
      {(state.failed || state.errors.form) && (
        <p role="alert" className="text-sm text-destructive">
          {state.failed ? t("failed") : t("errors.form")}
        </p>
      )}

      <div className="flex justify-between gap-3 border-t pt-4">
        <Button type="button" variant="outline" size="lg" onClick={onBack}>
          {t("back")}
        </Button>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("submitting") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
