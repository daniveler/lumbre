import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/core/auth/current-user";

import { getBookSummary } from "../data/books";
import { coverSrc } from "../domain/covers";
import { BookCover } from "./book-cover";

/** The book page (F2, T-045). For now: what was saved, and the notice after adding it (T-043). */
export async function BookPage({ bookId, notice }: { bookId: string; notice: string | undefined }) {
  const user = await getCurrentUser();
  const book = await getBookSummary(user.id, bookId);
  if (!book) {
    notFound();
  }
  const t = await getTranslations("reading.book");

  return (
    <div className="flex flex-col gap-6">
      {(notice === "added" || notice === "duplicate") && (
        <p role="status" className="rounded-lg border bg-card px-4 py-3 text-sm">
          {t(notice)}
        </p>
      )}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <BookCover
          src={book.coverPath && coverSrc(book.coverPath)}
          title={book.title}
          sizes="160px"
          className="w-32 shrink-0 sm:w-40"
        />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">{book.title}</h1>
          <p className="text-muted-foreground">
            {t("by", { authors: book.authors.join(", ") })}
            {book.publishedYear && ` · ${book.publishedYear}`}
          </p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t("comingSoon")}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/apps/reading">{t("backToLibrary")}</Link>
        </Button>
        <Button asChild>
          <Link href="/apps/reading/add">{t("addAnother")}</Link>
        </Button>
      </div>
    </div>
  );
}
