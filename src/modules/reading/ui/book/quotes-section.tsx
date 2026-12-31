"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useState, useTransition } from "react";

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
import { FormField } from "@/core/ui/form-field";

import { addQuote, editQuote, removeQuote } from "../../actions/book";
import { QUOTE_MAX } from "../../actions/book-forms";
import type { BookFormResult } from "../../actions/state";
import type { BookQuote } from "../../data/book-page";
import { TextareaField } from "./textarea-field";

type QuoteResult = BookFormResult<"text" | "page">;

/** "Citas": the quotes kept from the book (encrypted), by page; add, edit, delete. */
export function QuotesSection({
  id,
  bookId,
  quotes,
}: {
  id: string;
  bookId: string;
  quotes: BookQuote[];
}) {
  const t = useTranslations("reading.book");
  // "new" while adding, a quote's id while editing it.
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-28 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-xl font-semibold">
          {t("quotes.title")}
        </h2>
        {open !== "new" && (
          <Button variant="outline" size="sm" onClick={() => setOpen("new")}>
            {t("quotes.add")}
          </Button>
        )}
      </div>

      {open === "new" && (
        <QuoteForm save={(data) => addQuote(bookId, data)} onDone={() => setOpen(null)} />
      )}
      {quotes.length === 0 && open !== "new" && (
        <p className="text-sm text-muted-foreground">{t("quotes.empty")}</p>
      )}
      <ul className="flex flex-col gap-3">
        {quotes.map((quote) => (
          <li key={quote.id}>
            {open === quote.id ? (
              <QuoteForm
                quote={quote}
                save={(data) => editQuote(quote.id, data)}
                onDone={() => setOpen(null)}
              />
            ) : (
              <Quote quote={quote} onEdit={() => setOpen(quote.id)} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Quote({ quote, onEdit }: { quote: BookQuote; onEdit: () => void }) {
  const t = useTranslations("reading.book");
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () => {
    setFailed(false);
    startTransition(async () => {
      const result = await removeQuote(quote.id);
      if (result.ok) {
        setConfirming(false);
      } else {
        setFailed(true);
      }
    });
  };

  return (
    <figure className="group flex gap-3 rounded-xl border bg-card py-3 pr-2 pl-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 border-l-2 border-primary pl-4">
        <blockquote className="text-[15px] leading-relaxed whitespace-pre-line">
          «{quote.text}»
        </blockquote>
        {quote.page !== null && (
          <figcaption className="text-sm text-muted-foreground">
            {t("quotes.pageOf", { page: quote.page })}
          </figcaption>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
        <Button variant="ghost" size="icon-sm" aria-label={t("quotes.edit")} onClick={onEdit}>
          <PencilIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("quotes.delete")}
          onClick={() => setConfirming(true)}
        >
          <Trash2Icon />
        </Button>
      </div>
      <AlertDialog open={confirming} onOpenChange={(value) => !pending && setConfirming(value)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("quotes.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("quotes.deleteDescription")}</AlertDialogDescription>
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
    </figure>
  );
}

function QuoteForm({
  quote,
  save,
  onDone,
}: {
  quote?: BookQuote;
  save: (data: FormData) => Promise<QuoteResult>;
  onDone: () => void;
}) {
  const t = useTranslations("reading.book");
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [pending, startTransition] = useTransition();
  const error = (field: "text" | "page") => {
    const code = result && !result.ok && "errors" in result ? result.errors[field] : undefined;
    return code ? t(`errors.${code}`) : undefined;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const answer = await save(data);
      if (answer.ok) {
        onDone();
      } else {
        setResult(answer);
      }
    });
  };

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-xl border bg-card p-4"
    >
      <TextareaField
        name="text"
        label={t("quotes.text")}
        defaultValue={quote?.text}
        maxLength={QUOTE_MAX}
        rows={4}
        required
        autoFocus
        error={error("text")}
      />
      <div className="w-32">
        <FormField
          name="page"
          label={t("quotes.page")}
          inputMode="numeric"
          defaultValue={quote?.page ?? undefined}
          error={error("page")}
        />
      </div>
      {result && !result.ok && "failed" in result && (
        <p role="alert" className="text-sm text-destructive">
          {t("failed")}
        </p>
      )}
      <div className="flex justify-end gap-2">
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
