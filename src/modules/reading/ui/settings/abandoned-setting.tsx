"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { saveAbandonedThreshold } from "../../actions/settings";
import { ABANDONED_AFTER_MONTHS_MAX, ABANDONED_AFTER_MONTHS_MIN } from "../../db/constants";
import { SelectField } from "../select-field";

const months = Array.from(
  { length: ABANDONED_AFTER_MONTHS_MAX - ABANDONED_AFTER_MONTHS_MIN + 1 },
  (_, i) => ABANDONED_AFTER_MONTHS_MIN + i,
);

/**
 * "Considerar abandonado un libro tras … meses sin actividad". Saved as soon as it changes, like the other
 * settings that are a single choice, and put back if saving fails.
 */
export function AbandonedSetting({ saved }: { saved: number }) {
  const t = useTranslations("reading.settings.abandoned");
  const [value, setValue] = useState(saved);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const [pending, startTransition] = useTransition();

  const onChange = (next: number) => {
    const previous = value;
    setValue(next);
    setStatus("idle");
    startTransition(async () => {
      const result = await saveAbandonedThreshold(next);
      if (result.ok) {
        setStatus("saved");
      } else {
        setValue(previous);
        setStatus("failed");
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <SelectField
        label={t("label")}
        className="sm:max-w-xs"
        value={String(value)}
        disabled={pending}
        onChange={(event) => onChange(Number(event.target.value))}
        options={months.map((count) => ({ value: String(count), label: t("option", { count }) }))}
      />
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {status === "saved" && !pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("saved")}
        </p>
      )}
      {status === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {t("failed")}
        </p>
      )}
    </div>
  );
}
