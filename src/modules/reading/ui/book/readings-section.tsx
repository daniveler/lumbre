import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import type { BookReading } from "../../data/book-page";
import { daysTaken } from "../../domain/readings";
import type { BookStatus } from "../../domain/status";
import { RatingStars } from "../library/rating-stars";
import { useDayFormat } from "../library/use-day-format";
import { Markdown } from "./markdown";
import { AddPastReading, ReadingItemActions } from "./reading-item-actions";

const longDay = { day: "numeric", month: "long", year: "numeric" } as const;
const noon = (day: string) => new Date(`${day}T12:00:00Z`);

/**
 * "Lecturas": every reading of the book, newest first, as a timeline, each with its stars, review, and edit /
 * delete. Starting, finishing and re-reading are in the header (`ReadingActions`); abandoning comes in T-047.
 */
export function ReadingsSection({
  id,
  bookId,
  bookTitle,
  readings,
  status,
  lastActivityAt,
}: {
  id: string;
  bookId: string;
  bookTitle: string;
  /** Oldest first. */
  readings: BookReading[];
  status: BookStatus;
  lastActivityAt: Date;
}) {
  const t = useTranslations("reading.book.readings");
  const format = useFormatter();
  const day = useDayFormat();

  const summary = (reading: BookReading) => {
    if (reading.endedOn === null) {
      // An open reading with no recent activity: the book shows as abandoned (spec, "Status").
      return status === "abandoned"
        ? t("stale", { date: format.dateTime(lastActivityAt, longDay) })
        : t("ongoing");
    }
    if (reading.outcome === "abandoned") {
      return t("abandoned");
    }
    const days = daysTaken(reading.startedOn, reading.endedOn);
    return days === null ? null : t("days", { count: days });
  };

  const dates = (reading: BookReading) => {
    if (reading.endedOn === null) {
      return reading.startedOn && t("since", { date: day(reading.startedOn, longDay) });
    }
    if (reading.startedOn === null) {
      return t("on", { date: day(reading.endedOn, longDay) });
    }
    return format.dateTimeRange(noon(reading.startedOn), noon(reading.endedOn), longDay);
  };

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-28 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-xl font-semibold">
          {t("title")}
        </h2>
        <AddPastReading bookId={bookId} bookTitle={bookTitle} />
      </div>
      {readings.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="ml-1.5 flex flex-col border-l-2">
          {readings
            .map((reading, index) => ({ reading, n: index + 1 }))
            .reverse()
            .map(({ reading, n }) => {
              const text = summary(reading);
              const when = dates(reading);
              return (
                <li key={reading.id} className="relative flex gap-2 pb-5 pl-5 last:pb-1">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1 -left-[7px] size-3 rounded-full",
                      reading.endedOn === null ? "bg-primary" : "bg-muted-foreground",
                    )}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="flex flex-wrap items-center gap-x-2 text-[15px]">
                      <strong className="font-semibold">
                        {t("ordinal", { n })}
                        {text && ` · ${text}`}
                      </strong>
                      {reading.rating !== null && reading.outcome === "finished" && (
                        <RatingStars rating={reading.rating} />
                      )}
                    </p>
                    {when && <p className="text-sm text-muted-foreground">{when}</p>}
                    {reading.review && (
                      <div className="mt-2 text-muted-foreground [&_.markdown]:text-sm">
                        <Markdown>{reading.review}</Markdown>
                      </div>
                    )}
                  </div>
                  <ReadingItemActions reading={reading} bookTitle={bookTitle} />
                </li>
              );
            })}
        </ol>
      )}
    </section>
  );
}
