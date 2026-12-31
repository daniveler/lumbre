"use client";

import { cn } from "cn";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { type LibraryView, libraryViews } from "../../domain/library-view";

const ICONS = { list: ListIcon, grid: LayoutGridIcon } as const;

/** List / grid switch (two toggle buttons). */
export function ViewToggle({
  view,
  onChange,
}: {
  view: LibraryView;
  onChange: (view: LibraryView) => void;
}) {
  const t = useTranslations("reading.library");
  return (
    <div role="group" aria-label={t("view")} className="flex overflow-hidden rounded-lg border">
      {libraryViews.map((option) => {
        const Icon = ICONS[option];
        return (
          <button
            key={option}
            type="button"
            aria-label={t(option)}
            aria-pressed={view === option}
            onClick={() => onChange(option)}
            className={cn(
              "flex size-9 items-center justify-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
              view === option
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
