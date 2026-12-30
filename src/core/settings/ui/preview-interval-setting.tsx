"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/core/ui/form-field";

import { savePreviewInterval } from "../actions";
import { PREVIEW_INTERVAL_MAX_S, PREVIEW_INTERVAL_MIN_S } from "../form-state";

const limits = { min: PREVIEW_INTERVAL_MIN_S, max: PREVIEW_INTERVAL_MAX_S };

/** Seconds between home preview slides. Validated on the server, so messages come from our catalogs. */
export function PreviewIntervalSetting({ saved }: { saved: number }) {
  const t = useTranslations("settings.home");
  const [state, formAction, pending] = useActionState(savePreviewInterval, {
    value: String(saved),
    error: null,
    saved: false,
  });

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4 sm:max-w-xs">
      <FormField
        name="previewIntervalS"
        label={t("interval")}
        type="number"
        inputMode="numeric"
        min={limits.min}
        max={limits.max}
        step={1}
        defaultValue={state.value}
        hint={t("intervalHint", limits)}
        error={state.error ? t(`errors.${state.error}`, limits) : undefined}
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
        {state.saved && !pending && (
          <p role="status" className="text-sm text-muted-foreground">
            {t("saved")}
          </p>
        )}
      </div>
    </form>
  );
}
