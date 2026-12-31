import { cn } from "cn";
import { StarIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { RATING_MAX } from "../../db/constants";

/** A rating as stars, read as "4 de 5 estrellas". */
export function RatingStars({ rating, className }: { rating: number; className?: string }) {
  const t = useTranslations("reading.library");
  return (
    <span
      role="img"
      aria-label={t("rating", { rating })}
      className={cn("inline-flex gap-0.5", className)}
    >
      {Array.from({ length: RATING_MAX }, (_, i) => (
        <StarIcon
          key={i}
          aria-hidden="true"
          className={cn("size-3.5", i < rating ? "fill-primary text-primary" : "text-border")}
        />
      ))}
    </span>
  );
}
