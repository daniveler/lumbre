"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { saveNotes } from "../../actions/book";
import { NOTES_MAX } from "../../actions/book-forms";
import { Markdown } from "./markdown";

/** "Notas": the book's notes in Markdown (encrypted), with "Escribir / Vista previa" while editing. */
export function NotesSection({
  id,
  bookId,
  notes,
}: {
  id: string;
  bookId: string;
  notes: string | null;
}) {
  const t = useTranslations("reading.book");
  const fieldId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const editing = draft !== null;

  const edit = () => {
    setDraft(notes ?? "");
    setTab("write");
    setError(null);
  };

  const save = () => {
    if (draft === null) {
      return;
    }
    startTransition(async () => {
      const result = await saveNotes(bookId, draft);
      if (result.ok) {
        setDraft(null);
      } else {
        setError(
          "failed" in result ? t("failed") : t(`errors.${result.errors.notes ?? "invalid"}`),
        );
      }
    });
  };

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-28 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-xl font-semibold">
          {t("notes.title")}
        </h2>
        {!editing && notes && (
          <Button variant="outline" size="sm" onClick={edit}>
            {t("notes.edit")}
          </Button>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <div className="flex gap-1" role="group" aria-label={t("notes.mode")}>
            {(["write", "preview"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={tab === value ? "secondary" : "ghost"}
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
              >
                {t(`notes.${value}`)}
              </Button>
            ))}
          </div>
          {tab === "write" ? (
            <>
              <label htmlFor={fieldId} className="sr-only">
                {t("notes.label")}
              </label>
              <Textarea
                id={fieldId}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={NOTES_MAX}
                rows={12}
                autoFocus
                aria-describedby={`${fieldId}-hint`}
                aria-invalid={error ? true : undefined}
                className="min-h-60 font-mono text-sm"
              />
              <p id={`${fieldId}-hint`} className="text-xs text-muted-foreground">
                {t("notes.hint")}
              </p>
            </>
          ) : (
            <div className="min-h-60 rounded-lg border px-4 py-3">
              {draft.trim() ? (
                <Markdown>{draft}</Markdown>
              ) : (
                <p className="text-sm text-muted-foreground">{t("notes.previewEmpty")}</p>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={pending} onClick={() => setDraft(null)}>
              {t("cancel")}
            </Button>
            <Button disabled={pending} onClick={save}>
              {pending ? t("saving") : t("save")}
            </Button>
          </div>
        </div>
      ) : notes ? (
        <div className={cn("rounded-xl border bg-card px-5 py-4")}>
          <Markdown>{notes}</Markdown>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-5">
          <p className="text-sm text-muted-foreground">{t("notes.empty")}</p>
          <Button variant="outline" size="sm" onClick={edit}>
            {t("notes.add")}
          </Button>
        </div>
      )}
    </section>
  );
}
