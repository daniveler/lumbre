import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import type { BookPageData } from "../../data/book-page";
import { coverSrc } from "../../domain/covers";
import type { LibraryBook } from "../../domain/library";
import { seriesSuggestion } from "../../domain/series";
import { BookCover } from "../book-cover";
import { BookLabel } from "../library/book-label";
import { RatingStars } from "../library/rating-stars";
import { useDayFormat } from "../library/use-day-format";
import { BookMenu } from "./book-menu";
import { ReadingActions } from "./reading-actions";
import { SeriesPrompt } from "./series-prompt";

const longDay = { day: "numeric", month: "long", year: "numeric" } as const;

/** F2 header: cover, status, title, authors and series, the rating of the last finished reading. */
export function BookHeader({ book, overview }: { book: BookPageData; overview: LibraryBook }) {
  const t = useTranslations("reading.book");
  const day = useDayFormat();
  const suggestion = seriesSuggestion(book);
  const meta = [
    book.authors.join(", "),
    book.publishedYear,
    book.pageCount && t("pages", { count: book.pageCount }),
    book.genres[0],
  ].filter(Boolean);

  return (
    <header className="flex flex-col gap-5 rounded-xl border bg-card p-5 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/apps/reading"
          className="-ml-1 flex items-center gap-1 rounded-md px-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
          {t("backToLibrary")}
        </Link>
        <BookMenu bookId={book.id} title={book.title} />
      </div>
      <div className="flex gap-5 sm:items-end sm:gap-8">
        <BookCover
          src={book.coverPath && coverSrc(book.coverPath)}
          title={book.title}
          sizes="(min-width: 640px) 160px, 96px"
          className="w-24 shrink-0 self-start shadow-lg sm:w-40"
        />
        <div className="flex min-w-0 flex-col items-start gap-2.5">
          <StatusBadge overview={overview} day={day} />
          <h1 className="text-2xl leading-tight font-semibold tracking-tight break-words sm:text-4xl">
            {book.title}
          </h1>
          {book.subtitle && <p className="-mt-1 text-muted-foreground">{book.subtitle}</p>}
          <p className="text-sm text-muted-foreground sm:text-base">{meta.join(" · ")}</p>
          {book.seriesName && (
            <p className="text-sm font-medium">
              {book.seriesNumber
                ? t("series", { name: book.seriesName, number: book.seriesNumber })
                : book.seriesName}
            </p>
          )}
          {overview.rating && <RatingStars rating={overview.rating} className="[&_svg]:size-4" />}
          <div className="mt-2 flex flex-wrap gap-2">
            <ReadingActions
              bookId={book.id}
              bookTitle={book.title}
              status={overview.status}
              openReading={book.readings.find((reading) => reading.endedOn === null) ?? null}
              hasReadings={book.readings.length > 0}
            />
          </div>
        </div>
      </div>
      {suggestion && (
        <SeriesPrompt bookId={book.id} bookTitle={book.title} suggestion={suggestion} />
      )}
    </header>
  );
}

function StatusBadge({
  overview,
  day,
}: {
  overview: LibraryBook;
  day: ReturnType<typeof useDayFormat>;
}) {
  const t = useTranslations("reading.book.status");
  const badge = "rounded-full px-2.5 py-1 text-[13px] font-semibold";
  switch (overview.status) {
    case "reading":
      return (
        <span className={`${badge} bg-primary text-primary-foreground`}>
          {overview.startedOn
            ? t("readingSince", { date: day(overview.startedOn, longDay) })
            : t("reading")}
        </span>
      );
    case "finished":
      return (
        <span className={`${badge} border text-success`}>
          {overview.finishedOn
            ? t("finishedOn", { date: day(overview.finishedOn, longDay) })
            : t("finished")}
        </span>
      );
    case "abandoned":
      return <span className={`${badge} bg-muted text-muted-foreground`}>{t("abandoned")}</span>;
    case "pending":
      return <BookLabel book={overview} className={`${badge} bg-muted`} />;
  }
}
