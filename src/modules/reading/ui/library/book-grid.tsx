import Link from "next/link";

import type { LibraryBook } from "../../domain/library";
import { coverSrc } from "../../domain/covers";
import { BookCover } from "../book-cover";
import { bookHref } from "./book-meta";
import { BookLabel } from "./book-label";
import { RatingStars } from "./rating-stars";

/** The library as a grid of covers (as in B1): title, author, rating or status. */
export function BookGrid({ books }: { books: LibraryBook[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-x-4 sm:gap-y-6 sm:p-4">
      {books.map((book) => (
        <li key={book.id}>
          <Link
            href={bookHref(book.id)}
            className="group flex flex-col gap-1.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <BookCover
              src={book.coverPath && coverSrc(book.coverPath)}
              title={book.title}
              sizes="(min-width: 640px) 150px, 30vw"
              className="transition-transform group-hover:-translate-y-0.5"
            />
            <span className="line-clamp-2 text-[13px] leading-snug font-semibold sm:text-sm">
              {book.title}
            </span>
            <span className="hidden truncate text-[13px] text-muted-foreground sm:block">
              {book.authors.join(", ")}
            </span>
            {book.status === "finished" && book.rating ? (
              <RatingStars rating={book.rating} />
            ) : (
              <BookLabel book={book} />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
