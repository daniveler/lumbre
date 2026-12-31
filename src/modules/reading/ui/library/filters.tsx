"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { acquisitions } from "../../db/constants";
import type { LibraryFilters, StatusFilter } from "../../domain/library";
import { bookStatuses } from "../../domain/status";

export const statusFilters: StatusFilter[] = ["all", ...bookStatuses];

type Change = (changes: Partial<LibraryFilters>) => void;

const SELECT =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";
const HEADING = "px-2 text-xs font-semibold text-muted-foreground";

/** Desktop status facets (B2): one toggle button per status with its count. */
export function StatusFacets({
  status,
  counts,
  onChange,
}: {
  status: StatusFilter;
  counts: Record<StatusFilter, number>;
  onChange: Change;
}) {
  const t = useTranslations("reading.library");
  const headingId = useId();
  return (
    <div role="group" aria-labelledby={headingId} className="flex flex-col gap-0.5">
      <span id={headingId} className={cn(HEADING, "pb-1.5")}>
        {t("status")}
      </span>
      {statusFilters.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={status === option}
          onClick={() => onChange({ status: option })}
          className={cn(
            "flex h-9 items-center justify-between rounded-lg px-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
            status === option && "bg-secondary font-semibold",
          )}
        >
          {t(`facets.${option}`)}
          <span className="text-[13px] font-normal text-muted-foreground">{counts[option]}</span>
        </button>
      ))}
    </div>
  );
}

/** Mobile status select: "Pendientes · 3". */
export function StatusSelect({
  status,
  counts,
  onChange,
  id,
}: {
  status: StatusFilter;
  counts: Record<StatusFilter, number>;
  onChange: Change;
  id: string;
}) {
  const t = useTranslations("reading.library");
  return (
    <select
      id={id}
      value={status}
      onChange={(event) => onChange({ status: event.target.value as StatusFilter })}
      className={cn(SELECT, "h-10 w-auto text-base")}
    >
      {statusFilters.map((option) => (
        <option key={option} value={option}>
          {t("statusOption", { label: t(`facets.${option}`), count: counts[option] })}
        </option>
      ))}
    </select>
  );
}

/** Acquisition, genre, author and year read: the side column on desktop, the "Filtros" sheet on mobile. */
export function FilterFields({
  filters,
  options,
  onChange,
}: {
  filters: LibraryFilters;
  options: { genres: string[]; authors: string[]; years: number[] };
  onChange: Change;
}) {
  const t = useTranslations("reading.library");
  const tAcquisition = useTranslations("reading.acquisition");
  const ids = { acquisition: useId(), genre: useId(), author: useId(), year: useId() };

  const toggle = (value: (typeof acquisitions)[number], checked: boolean) =>
    onChange({
      acquisitions: checked
        ? acquisitions.filter((option) => option === value || filters.acquisitions.includes(option))
        : filters.acquisitions.filter((option) => option !== value),
    });

  const select = (
    key: "genre" | "author" | "year",
    label: string,
    values: (string | number)[],
    current: string | number | null,
  ) =>
    values.length > 0 && (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids[key]} className={HEADING}>
          {label}
        </label>
        <select
          id={ids[key]}
          value={current ?? ""}
          onChange={(event) => {
            const value = event.target.value || null;
            onChange({ [key]: key === "year" && value ? Number(value) : value });
          }}
          className={SELECT}
        >
          <option value="">{t("any")}</option>
          {values.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-labelledby={ids.acquisition} className="flex flex-col gap-2">
        <span id={ids.acquisition} className={HEADING}>
          {t("acquisition")}
        </span>
        {acquisitions.map((value) => (
          <label key={value} className="flex items-center gap-2.5 px-2 text-sm">
            <input
              type="checkbox"
              checked={filters.acquisitions.includes(value)}
              onChange={(event) => toggle(value, event.target.checked)}
              className="size-4 accent-primary"
            />
            {tAcquisition(value)}
          </label>
        ))}
      </div>
      {select("genre", t("genre"), options.genres, filters.genre)}
      {select("author", t("author"), options.authors, filters.author)}
      {select("year", t("year"), options.years, filters.year)}
    </div>
  );
}

/** How many of the side filters are on (the "Filtros (2)" button on mobile). */
export function activeFilterCount(filters: LibraryFilters): number {
  return (
    filters.acquisitions.length +
    Number(filters.genre !== null) +
    Number(filters.author !== null) +
    Number(filters.year !== null)
  );
}
