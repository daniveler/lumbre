import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Home layout (docs/specs/home-previews.md). Desktop: a three-column grid where the featured card spans two
 * columns and two rows and the other cards fill the rest. Phones and tablets: the featured card on top and the
 * others in a row that scrolls sideways. The same markup serves both: below `lg`, "Otras apps" is a scrolling
 * list; from `lg`, its wrappers use `display: contents` so the cards become cells of the grid.
 */
export function HomeGrid({
  featured,
  others,
  othersLabel,
}: {
  featured: ReactNode;
  others: { key: string; card: ReactNode }[];
  othersLabel: string;
}) {
  const othersHeadingId = useId();
  const hasOthers = others.length > 0;
  return (
    <div className={cn("grid gap-5", hasOthers && "lg:grid-cols-3")}>
      <div className={cn("flex min-h-80 flex-col", hasOthers && "lg:col-span-2 lg:row-span-2")}>
        {featured}
      </div>
      {hasOthers && (
        <section
          aria-labelledby={othersHeadingId}
          className="flex min-w-0 flex-col gap-3 lg:contents"
        >
          <h2
            id={othersHeadingId}
            className="text-sm font-semibold text-muted-foreground lg:sr-only"
          >
            {othersLabel}
          </h2>
          <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:-mx-6 md:scroll-px-6 md:px-6 lg:contents">
            {others.map(({ key, card }) => (
              <li key={key} className="flex min-h-64 w-72 shrink-0 snap-start flex-col lg:w-auto">
                {card}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
