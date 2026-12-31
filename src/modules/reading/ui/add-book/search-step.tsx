"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import type { BookCandidate } from "../../integrations/book-provider";
import { BookCover } from "../book-cover";
import type { BookSearchState } from "./use-book-search";

const GRID = "grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 md:grid-cols-4";

/** Step 1 of "Añadir libro" (A2): one search box and the results as covers, or "Añadir a mano". */
export function SearchStep({
  query,
  onQueryChange,
  state,
  onRetry,
  onPick,
  onManual,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  state: BookSearchState;
  onRetry: () => void;
  onPick: (candidate: BookCandidate) => void;
  onManual: () => void;
}) {
  const t = useTranslations("reading.add.search");
  const locale = useLocale();
  const ids = { input: useId(), hint: useId() };
  const languages = new Intl.DisplayNames([locale], { type: "language" });

  const meta = (candidate: BookCandidate) =>
    [
      candidate.authors.join(", "),
      candidate.publishedYear,
      candidate.pageCount && t("pages", { count: candidate.pageCount }),
      candidate.language && candidate.language !== locale && languages.of(candidate.language),
    ]
      .filter(Boolean)
      .join(" · ");

  const source = state.status === "done" ? state.results[0]?.source : undefined;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.input}>{t("label")}</Label>
        <Input
          id={ids.input}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          aria-describedby={ids.hint}
          className="h-11 text-base md:text-base"
        />
        <p id={ids.hint} className="text-sm text-muted-foreground">
          {t("hint")}
        </p>
      </div>

      <p role="status" className="sr-only">
        {state.status === "loading" && t("searching")}
        {state.status === "done" && t("results", { count: state.results.length })}
      </p>

      {state.status === "loading" && (
        <div className={GRID} aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="aspect-[2/3] w-full rounded-md" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      )}

      {state.status === "done" &&
        (state.results.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className={GRID}>
            {state.results.map((candidate) => (
              <li key={`${candidate.source}:${candidate.externalId}`}>
                <button
                  type="button"
                  onClick={() => onPick(candidate)}
                  className="group flex w-full flex-col gap-1.5 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <BookCover
                    src={candidate.coverUrl}
                    title={candidate.title}
                    sizes="(min-width: 768px) 170px, 45vw"
                    className="transition-transform group-hover:-translate-y-0.5"
                  />
                  <span className="text-sm leading-snug font-semibold group-hover:underline">
                    {candidate.title}
                  </span>
                  <span className="text-xs text-muted-foreground">{meta(candidate)}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}

      {state.status === "unavailable" && (
        <div role="alert" className="flex flex-col items-start gap-3 text-sm">
          <p>{t("unavailable")}</p>
          <Button type="button" variant="outline" onClick={onRetry}>
            {t("retry")}
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span className="text-sm text-muted-foreground">{source && t(`source.${source}`)}</span>
        <Button
          type="button"
          variant="link"
          className="px-0 text-sm font-semibold"
          onClick={onManual}
        >
          {t("manual")}
        </Button>
      </div>
    </div>
  );
}
