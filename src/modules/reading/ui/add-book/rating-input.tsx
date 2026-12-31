"use client";

import { cn } from "cn";
import { StarIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { RATING_MAX, RATING_MIN } from "../../db/constants";

/** 1–5 whole stars as a radio group (keyboard: arrows), plus "Sin valorar". Submits `rating`. */
export function RatingInput({
  error,
  defaultValue = null,
}: {
  error?: string;
  defaultValue?: number | null;
}) {
  const t = useTranslations("reading.add.form");
  const [value, setValue] = useState<number | null>(defaultValue);
  const stars = Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, i) => RATING_MIN + i);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{t("rating")}</legend>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex">
          {stars.map((star) => (
            <label
              key={star}
              className="cursor-pointer rounded-md p-1 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
            >
              <input
                type="radio"
                name="rating"
                value={star}
                checked={value === star}
                onChange={() => setValue(star)}
                className="sr-only"
              />
              <StarIcon
                aria-hidden="true"
                className={cn(
                  "size-6",
                  value !== null && star <= value
                    ? "fill-primary text-primary"
                    : "text-muted-foreground",
                )}
              />
              <span className="sr-only">{t("stars", { count: star })}</span>
            </label>
          ))}
        </div>
        {value !== null && (
          <button
            type="button"
            onClick={() => setValue(null)}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            {t("clearRating")}
          </button>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </fieldset>
  );
}
