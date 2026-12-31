import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { getCurrentUser } from "@/core/auth/current-user";

import { getBookPageData } from "../data/book-page";
import { coverSrc } from "../domain/covers";
import { toLibraryBook } from "../domain/library";
import { BookHeader } from "./book/book-header";
import { DetailsSection } from "./book/details-section";
import { NotesSection } from "./book/notes-section";
import { QuotesSection } from "./book/quotes-section";
import { ReadingsSection } from "./book/readings-section";

const SECTIONS = {
  readings: "lecturas",
  notes: "notas",
  quotes: "citas",
  details: "datos",
} as const;

/** The book page (F2, T-045): header, section links, synopsis, readings, notes, quotes and details. */
export async function BookPage({ bookId, notice }: { bookId: string; notice: string | undefined }) {
  const user = await getCurrentUser();
  const book = await getBookPageData(user.id, bookId);
  if (!book) {
    notFound();
  }
  const t = await getTranslations("reading.book");
  const overview = toLibraryBook(book, book.readings, {
    now: new Date(),
    abandonedAfterMonths: book.abandonedAfterMonths,
  });
  const nav = [
    [SECTIONS.readings, t("readings.title")],
    [SECTIONS.notes, t("notes.title")],
    [SECTIONS.quotes, t("quotes.nav", { count: book.quotes.length })],
    [SECTIONS.details, t("details.title")],
  ] as const;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      {(notice === "added" || notice === "duplicate") && (
        <p role="status" className="rounded-lg border bg-card px-4 py-3 text-sm">
          {t(notice)}
        </p>
      )}
      <BookHeader book={book} overview={overview} />
      <nav
        aria-label={t("sections")}
        className="sticky top-14 z-[5] -mx-4 flex gap-6 overflow-x-auto border-b bg-background px-4 text-sm md:-mx-6 md:px-6"
      >
        {nav.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 border-b-2 border-transparent py-3 text-muted-foreground hover:border-border hover:text-foreground"
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="grid items-start gap-8 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-8">
          {book.synopsis && (
            <details className="group rounded-xl border bg-card px-5 py-3.5">
              <summary className="cursor-pointer font-semibold">
                {t("synopsis")}{" "}
                <span className="font-normal text-muted-foreground">{t("synopsisHidden")}</span>
              </summary>
              <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed whitespace-pre-line">
                {book.synopsis}
              </p>
            </details>
          )}
          <ReadingsSection
            id={SECTIONS.readings}
            bookId={book.id}
            bookTitle={book.title}
            readings={book.readings}
            status={overview.status}
            lastActivityAt={book.lastActivityAt}
          />
          <NotesSection id={SECTIONS.notes} bookId={book.id} notes={book.notes} />
          <QuotesSection id={SECTIONS.quotes} bookId={book.id} quotes={book.quotes} />
        </div>
        <DetailsSection
          id={SECTIONS.details}
          bookId={book.id}
          cover={book.coverPath && coverSrc(book.coverPath)}
          details={pickDetails(book)}
        />
      </div>
    </div>
  );
}

/** Only the editable details go to the browser (not the notes, readings or quotes again). */
function pickDetails(book: NonNullable<Awaited<ReturnType<typeof getBookPageData>>>) {
  const {
    title,
    subtitle,
    authors,
    seriesName,
    seriesNumber,
    pageCount,
    publishedYear,
    publisher,
    isbn13,
    genres,
    acquisition,
    priority,
    synopsis,
  } = book;
  return {
    title,
    subtitle,
    authors,
    seriesName,
    seriesNumber,
    pageCount,
    publishedYear,
    publisher,
    isbn13,
    genres,
    acquisition,
    priority,
    synopsis,
  };
}
