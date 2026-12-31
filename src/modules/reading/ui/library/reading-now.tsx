import { useTranslations } from "next-intl";
import Link from "next/link";
import { useId } from "react";

import type { LibraryBook } from "../../domain/library";
import { coverSrc } from "../../domain/covers";
import { BookCover } from "../book-cover";
import { bookHref } from "./book-meta";
import { useDayFormat } from "./use-day-format";

/** "Leyendo ahora": a card per book being read; a sideways row on mobile. */
export function ReadingNow({ books }: { books: LibraryBook[] }) {
  const t = useTranslations("reading.library");
  const formatDay = useDayFormat();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="text-base font-semibold">
        {t("readingNow")}
      </h2>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] sm:gap-4 sm:overflow-visible sm:px-0">
        {books.map((book) => (
          <li key={book.id} className="w-72 shrink-0 snap-start sm:w-auto">
            <Link
              href={bookHref(book.id)}
              className="flex h-full gap-4 rounded-xl border bg-card p-3 outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-4"
            >
              <BookCover
                src={book.coverPath && coverSrc(book.coverPath)}
                title={book.title}
                sizes="64px"
                className="w-14 shrink-0 rounded sm:w-16"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <span className="leading-snug font-semibold">{book.title}</span>
                <span className="text-sm text-muted-foreground">{book.authors.join(", ")}</span>
                {book.startedOn && (
                  <span className="mt-auto text-[13px] font-medium text-primary">
                    {t("since", {
                      date: formatDay(book.startedOn, {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }),
                    })}
                  </span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
