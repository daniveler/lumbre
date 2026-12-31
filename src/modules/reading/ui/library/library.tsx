"use client";

import { SearchIcon, SlidersHorizontalIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import {
  defaultLibraryFilters,
  filterOptions,
  type LibraryBook,
  type LibraryFilters,
  libraryFiltersToQuery,
  librarySorts,
  listBooks,
  statusCounts,
} from "../../domain/library";
import { LIBRARY_VIEW_COOKIE, type LibraryView } from "../../domain/library-view";
import { BookGrid } from "./book-grid";
import { BookList } from "./book-list";
import { activeFilterCount, FilterFields, StatusFacets, StatusSelect } from "./filters";
import { ReadingNow } from "./reading-now";
import { ViewToggle } from "./view-toggle";

const ONE_YEAR_S = 60 * 60 * 24 * 365;

/**
 * The library (B2): "Leyendo ahora" on top, then the books with filters at the side (a sheet on mobile) as a
 * list or a grid. Filtering and sorting happen here, on the whole library; the filters live in the URL, so a
 * filtered view can be bookmarked and survives a reload.
 */
export function Library({
  books,
  initialFilters,
  initialView,
}: {
  books: LibraryBook[];
  initialFilters: LibraryFilters;
  initialView: LibraryView;
}) {
  const t = useTranslations("reading.library");
  const locale = useLocale();
  const [filters, setFilters] = useState(initialFilters);
  const [view, setView] = useState(initialView);
  const ids = { heading: useId(), search: useId(), status: useId(), sort: useId() };

  const collator = useMemo(
    () => new Intl.Collator(locale, { sensitivity: "base", numeric: true }),
    [locale],
  );
  const options = useMemo(() => filterOptions(books, collator), [books, collator]);
  const readingNow = useMemo(
    () =>
      books
        .filter(({ status }) => status === "reading")
        .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt)),
    [books],
  );
  const shown = useMemo(() => listBooks(books, filters, collator), [books, filters, collator]);
  const counts = useMemo(() => statusCounts(books, filters), [books, filters]);

  useEffect(() => {
    const query = libraryFiltersToQuery(filters);
    const url = query ? `?${query}` : window.location.pathname;
    if (url !== `${window.location.search || window.location.pathname}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [filters]);

  const change = (changes: Partial<LibraryFilters>) =>
    setFilters((current) => ({ ...current, ...changes }));
  const clear = () => setFilters({ ...defaultLibraryFilters, sort: filters.sort });
  const changeView = (next: LibraryView) => {
    setView(next);
    document.cookie = `${LIBRARY_VIEW_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`;
  };
  const active = activeFilterCount(filters);
  const filtered = active > 0 || filters.q.trim() !== "" || filters.status !== "all";

  const search = (
    <div className="relative">
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={ids.search}
        type="search"
        aria-label={t("search")}
        placeholder={t("searchPlaceholder")}
        value={filters.q}
        onChange={(event) => change({ q: event.target.value })}
        className="h-10 pl-9 text-base md:text-sm"
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-7">
      {readingNow.length > 0 && <ReadingNow books={readingNow} />}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-7">
        <aside aria-label={t("filters")} className="hidden w-56 shrink-0 flex-col gap-6 lg:flex">
          {search}
          <StatusFacets status={filters.status} counts={counts} onChange={change} />
          <FilterFields filters={filters} options={options} onChange={change} />
          {filtered && (
            <Button type="button" variant="ghost" className="self-start" onClick={clear}>
              {t("clearFilters")}
            </Button>
          )}
        </aside>

        <section
          aria-labelledby={ids.heading}
          className="flex min-w-0 flex-1 flex-col gap-3 lg:gap-0"
        >
          <div className="flex flex-col gap-3 lg:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id={ids.heading} className="text-base font-semibold">
                <label htmlFor={ids.status}>{t("yourLibrary")}</label>
              </h2>
              <StatusSelect
                id={ids.status}
                status={filters.status}
                counts={counts}
                onChange={change}
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">{search}</div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button type="button" variant="outline" className="h-10">
                    <SlidersHorizontalIcon aria-hidden="true" />
                    {active > 0 ? t("filtersActive", { count: active }) : t("filters")}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="bottom"
                  closeLabel={t("closeFilters")}
                  className="max-h-[85dvh] overflow-y-auto p-4"
                >
                  <SheetHeader className="p-0">
                    <SheetTitle>{t("filters")}</SheetTitle>
                  </SheetHeader>
                  <FilterFields filters={filters} options={options} onChange={change} />
                  <div className="flex flex-wrap gap-2">
                    <SheetClose asChild>
                      <Button type="button">{t("showResults", { count: shown.length })}</Button>
                    </SheetClose>
                    {filtered && (
                      <Button type="button" variant="outline" onClick={clear}>
                        {t("clearFilters")}
                      </Button>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          <div className="overflow-hidden lg:rounded-xl lg:border lg:bg-card">
            <div className="flex items-center justify-between gap-3 border-b pb-3 lg:px-4 lg:py-3">
              <p role="status" className="text-[13px] text-muted-foreground">
                {t("count", { count: shown.length })}
              </p>
              <div className="flex items-center gap-2">
                <label htmlFor={ids.sort} className="sr-only">
                  {t("sort")}
                </label>
                <select
                  id={ids.sort}
                  value={filters.sort}
                  onChange={(event) =>
                    change({ sort: event.target.value as LibraryFilters["sort"] })
                  }
                  className="h-9 rounded-lg border border-input bg-transparent px-2 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                >
                  {librarySorts.map((sort) => (
                    <option key={sort} value={sort}>
                      {t(`sorts.${sort}`)}
                    </option>
                  ))}
                </select>
                <ViewToggle view={view} onChange={changeView} />
              </div>
            </div>

            {shown.length === 0 ? (
              <div className="flex flex-col items-start gap-3 py-8 text-sm text-muted-foreground lg:px-4">
                <p>{filtered || readingNow.length === 0 ? t("noMatches") : t("readingAbove")}</p>
                {filtered && (
                  <Button type="button" variant="outline" onClick={clear}>
                    {t("clearFilters")}
                  </Button>
                )}
              </div>
            ) : view === "grid" ? (
              <div className="pt-4 lg:pt-0">
                <BookGrid books={shown} />
              </div>
            ) : (
              <BookList books={shown} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
