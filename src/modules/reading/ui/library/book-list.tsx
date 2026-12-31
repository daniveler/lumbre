import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import type { LibraryBook } from "../../domain/library";
import { coverSrc } from "../../domain/covers";
import { BookCover } from "../book-cover";
import { authorLine, bookHref } from "./book-meta";
import { BookLabel } from "./book-label";
import { RatingStars } from "./rating-stars";
import { useDayFormat } from "./use-day-format";

/** The library as a list (B2): thumbnail, title, author and series, status or priority, rating, date read. */
export function BookList({ books }: { books: LibraryBook[] }) {
  const formatDay = useDayFormat();
  return (
    <ul>
      {books.map((book) => (
        <li key={book.id} className="border-b last:border-b-0">
          <Link
            href={bookHref(book.id)}
            className="flex items-center gap-3.5 px-0 py-2.5 outline-none hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-4"
          >
            <BookCover
              src={book.coverPath && coverSrc(book.coverPath)}
              title=""
              sizes="40px"
              className="w-10 shrink-0 rounded-sm shadow-none sm:w-9"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-[15px] font-semibold">{book.title}</span>
              <span className="truncate text-[13px] text-muted-foreground">{authorLine(book)}</span>
              {/* Mobile: rating and date, or the label, under the author. */}
              <span className="flex items-center gap-2 sm:hidden">
                {book.status === "finished" ? (
                  <>
                    {book.rating && <RatingStars rating={book.rating} />}
                    {book.finishedOn && (
                      <span className="text-[13px] text-muted-foreground">
                        {formatDay(book.finishedOn)}
                      </span>
                    )}
                  </>
                ) : (
                  <BookLabel book={book} />
                )}
              </span>
            </div>
            <BookLabel book={book} className="hidden w-28 shrink-0 sm:block" />
            <span className="hidden w-24 shrink-0 sm:block">
              {book.rating && book.status === "finished" && <RatingStars rating={book.rating} />}
            </span>
            <span className="hidden w-24 shrink-0 text-right text-[13px] text-muted-foreground sm:block">
              {book.finishedOn && formatDay(book.finishedOn)}
            </span>
            <ChevronRightIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground sm:hidden"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
