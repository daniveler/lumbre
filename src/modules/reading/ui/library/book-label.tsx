import { cn } from "cn";
import { useTranslations } from "next-intl";

import type { LibraryBook } from "../../domain/library";

/** What a book shows instead of a rating: its status, or for a pending book its priority ("Lo quiero"). */
export function BookLabel({ book, className }: { book: LibraryBook; className?: string }) {
  const t = useTranslations("reading.library.label");
  const text =
    book.status === "pending"
      ? book.acquisition === "wanted"
        ? t("wanted")
        : t(`priority.${book.priority}`)
      : t(book.status);
  return (
    <span
      className={cn(
        "text-[13px] font-medium",
        book.status === "finished" ? "text-success" : "text-muted-foreground",
        className,
      )}
    >
      {text}
    </span>
  );
}
