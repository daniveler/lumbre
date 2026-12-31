"use client";

import { cn } from "cn";
import { ChevronLeftIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { AddBookState, SearchBooksResult } from "../../actions/state";
import type { BookCandidate } from "../../integrations/book-provider";
import { ReviewStep } from "./review-step";
import { SearchStep } from "./search-step";
import { useBookSearch } from "./use-book-search";

const LIBRARY_PATH = "/apps/reading";

type Step = { kind: "search" } | { kind: "review"; candidate: BookCandidate | null };

/**
 * "Añadir libro" (A2, docs/specs/reading.md): two steps in one card, full width on mobile. The search and its
 * results stay while the user reviews a book, so "Atrás" returns to them as they were.
 */
export function AddBook({
  searchBooks,
  addBook,
}: {
  searchBooks: (input: string) => Promise<SearchBooksResult>;
  addBook: (state: AddBookState, data: FormData) => Promise<AddBookState>;
}) {
  const t = useTranslations("reading.add");
  const [step, setStep] = useState<Step>({ kind: "search" });
  const [query, setQuery] = useState("");
  const { state, retry } = useBookSearch(query, searchBooks);
  const titleId = useId();
  const stepLabel = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);
  const reviewing = step.kind === "review";

  // Moving between steps replaces the content: move focus to the step's label so screen readers announce it.
  useEffect(() => {
    if (moved.current) {
      stepLabel.current?.focus();
    }
    moved.current = true;
  }, [step.kind]);

  const back = () => setStep({ kind: "search" });

  return (
    <section
      aria-labelledby={titleId}
      className="mx-auto flex w-full max-w-3xl flex-col gap-5 sm:rounded-2xl sm:border sm:bg-card sm:p-6 sm:shadow-xl"
    >
      <header className="flex items-center justify-between gap-2">
        {reviewing ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            onClick={back}
            aria-label={t("backToResults")}
            className="sm:hidden"
          >
            <ChevronLeftIcon />
          </Button>
        ) : (
          <Button asChild variant="ghost" size="icon-lg" className="sm:hidden">
            <Link href={LIBRARY_PATH} aria-label={t("backToLibrary")}>
              <ChevronLeftIcon />
            </Link>
          </Button>
        )}
        <div className="flex flex-1 flex-col items-center gap-1 sm:items-start">
          <h1 id={titleId} className="text-lg font-semibold tracking-tight sm:text-2xl">
            {t("title")}
          </h1>
          <p ref={stepLabel} tabIndex={-1} className="text-sm text-muted-foreground outline-none">
            {reviewing ? t("step2") : t("step1")}
          </p>
        </div>
        <Button asChild variant="ghost" size="icon-lg">
          <Link href={LIBRARY_PATH} aria-label={t("close")}>
            <XIcon />
          </Link>
        </Button>
      </header>

      <div aria-hidden="true" className="flex gap-1.5">
        <span className="h-1 flex-1 rounded-full bg-primary" />
        <span className={cn("h-1 flex-1 rounded-full", reviewing ? "bg-primary" : "bg-border")} />
      </div>

      {step.kind === "search" ? (
        <SearchStep
          query={query}
          onQueryChange={setQuery}
          state={state}
          onRetry={retry}
          onPick={(candidate) => setStep({ kind: "review", candidate })}
          onManual={() => setStep({ kind: "review", candidate: null })}
        />
      ) : (
        <ReviewStep
          key={step.candidate ? `${step.candidate.source}:${step.candidate.externalId}` : "manual"}
          candidate={step.candidate}
          addBook={addBook}
          onBack={back}
        />
      )}
    </section>
  );
}
