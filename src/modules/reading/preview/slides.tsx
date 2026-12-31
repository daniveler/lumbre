import "server-only";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";

import type { ModuleContext, PreviewSlide } from "@/core/modules/types";

import { listLibraryBooks } from "../data/library";
import { coverSrc } from "../domain/covers";
import { todayIsoDate } from "../domain/dates";
import type { LibraryBook } from "../domain/library";
import { pickPreviewBooks } from "../domain/preview";
import { daysTaken } from "../domain/readings";
import { BookCover } from "../ui/book-cover";
import { bookHref } from "../ui/library/book-meta";
import { RatingStars } from "../ui/library/rating-stars";
import { useDayFormat } from "../ui/library/use-day-format";

/**
 * Reading's home slides (docs/specs/reading.md, "Home preview"): "Leyendo ahora", "Último terminado" and
 * "Siguiente en la lista", each only when it has a book. Sized with container queries, so they fit the featured
 * and the compact cards alike.
 */
export async function getReadingSlides({ userId, locale }: ModuleContext): Promise<PreviewSlide[]> {
  const now = new Date();
  const [books, t] = await Promise.all([
    listLibraryBooks(userId, now),
    getTranslations({ locale, namespace: "reading.preview" }),
  ]);
  const { readingNow, lastFinished, next } = pickPreviewBooks(books);
  const today = todayIsoDate(now);
  const slides: PreviewSlide[] = [];
  if (readingNow.length > 0) {
    slides.push({
      key: "reading-now",
      label: t("readingNow"),
      content: <ReadingNowSlide books={readingNow} today={today} />,
    });
  }
  if (lastFinished) {
    slides.push({
      key: "last-finished",
      label: t("lastFinished"),
      content: <LastFinishedSlide book={lastFinished} today={today} />,
    });
  }
  if (next) {
    slides.push({ key: "next", label: t("next"), content: <NextSlide book={next} /> });
  }
  return slides;
}

function ReadingNowSlide({ books, today }: { books: LibraryBook[]; today: string }) {
  const t = useTranslations("reading.preview");
  const started = (book: LibraryBook) =>
    book.startedOn && t("started", { days: daysTaken(book.startedOn, today)! - 1 });
  const [only] = books;
  if (books.length === 1 && only) {
    return <BookSlide book={only} meta={started(only)} />;
  }
  return (
    <ul className="grid grid-cols-3 gap-3 @md:gap-5">
      {books.map((book) => (
        <li key={book.id} className="flex min-w-0 flex-col gap-2">
          <Cover book={book} className="w-full max-w-28" />
          <BookLink book={book} className="line-clamp-2 text-sm leading-snug @md:text-base" />
          {book.startedOn && <span className="text-xs text-muted-foreground">{started(book)}</span>}
        </li>
      ))}
    </ul>
  );
}

function LastFinishedSlide({ book, today }: { book: LibraryBook; today: string }) {
  const t = useTranslations("reading.preview");
  const formatDay = useDayFormat();
  const finishedOn = book.finishedOn!;
  const date = formatDay(finishedOn, {
    day: "numeric",
    month: "long",
    ...(finishedOn.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
  });
  return (
    <BookSlide
      book={book}
      meta={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {book.rating !== null && <RatingStars rating={book.rating} />}
          <span>{t("finishedOn", { date })}</span>
        </span>
      }
    />
  );
}

function NextSlide({ book }: { book: LibraryBook }) {
  const t = useTranslations("reading.preview");
  return <BookSlide book={book} meta={t("priority", { priority: book.priority })} />;
}

/** One book: cover, title, authors and a line about it. */
function BookSlide({ book, meta }: { book: LibraryBook; meta: ReactNode }) {
  return (
    <div className="flex items-start gap-4 @md:gap-5">
      <Cover book={book} className="w-20 shrink-0 @md:w-24 @2xl:w-28" />
      <div className="flex min-w-0 flex-col gap-1">
        <BookLink book={book} className="text-base leading-snug @md:text-lg @2xl:text-2xl" />
        <span className="text-sm text-muted-foreground">{book.authors.join(", ")}</span>
        {meta && <span className="mt-2 text-[13px] text-muted-foreground">{meta}</span>}
      </div>
    </div>
  );
}

function Cover({ book, className }: { book: LibraryBook; className: string }) {
  return (
    <BookCover
      src={book.coverPath && coverSrc(book.coverPath)}
      title={book.title}
      sizes="112px"
      className={className}
    />
  );
}

function BookLink({ book, className }: { book: LibraryBook; className: string }) {
  return (
    <Link
      href={bookHref(book.id)}
      className={cn(
        "rounded-sm font-semibold hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      {book.title}
    </Link>
  );
}
