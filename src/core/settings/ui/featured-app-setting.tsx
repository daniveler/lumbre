"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";

import { Switch } from "@/components/ui/switch";

import type { SaveResult } from "../form-state";

type Choice = { featureLastOpened: boolean; featuredModuleId: string | null };

/**
 * Settings → Inicio: which app the home features (T-038). "Destacar la última app que has abierto" (on by default)
 * and "App destacada", used while the switch is off. Each change is saved at once and undone if saving fails.
 */
export function FeaturedAppSetting({
  saved,
  apps,
  save,
}: {
  saved: Choice;
  /** The user's enabled apps, in their order. */
  apps: { id: string; name: string }[];
  save: (choice: Choice) => Promise<SaveResult>;
}) {
  const t = useTranslations("settings.home.featured");
  const tSettings = useTranslations("settings");
  const ids = { switch: useId(), switchHint: useId(), select: useId(), selectHint: useId() };
  const [choice, setChoice] = useState<Choice>({
    featureLastOpened: saved.featureLastOpened,
    // What the select shows when nothing was chosen: the app the home falls back to (the first one).
    featuredModuleId: apps.some(({ id }) => id === saved.featuredModuleId)
      ? saved.featuredModuleId
      : (apps[0]?.id ?? null),
  });
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const change = (next: Choice) => {
    const previous = choice;
    setChoice(next);
    setFailed(false);
    startTransition(async () => {
      const result = await save(next);
      if (!result.ok) {
        setChoice(previous);
        setFailed(true);
      }
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={ids.switch} className="text-sm font-medium">
            {t("lastOpened")}
          </label>
          <p id={ids.switchHint} className="text-sm text-muted-foreground">
            {t("lastOpenedHint")}
          </p>
        </div>
        <Switch
          id={ids.switch}
          aria-describedby={ids.switchHint}
          checked={choice.featureLastOpened}
          disabled={pending}
          onCheckedChange={(featureLastOpened) => change({ ...choice, featureLastOpened })}
          className="mt-1"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.select} className="text-sm font-medium">
          {t("app")}
        </label>
        {apps.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noApps")}</p>
        ) : (
          <>
            <select
              id={ids.select}
              aria-describedby={ids.selectHint}
              value={choice.featuredModuleId ?? ""}
              disabled={choice.featureLastOpened || pending}
              onChange={(event) => change({ ...choice, featuredModuleId: event.target.value })}
              className="h-9 w-full max-w-64 rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
            >
              {apps.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <p id={ids.selectHint} className="text-sm text-muted-foreground">
              {choice.featureLastOpened ? t("appHintFallback") : t("appHint")}
            </p>
          </>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {tSettings("saveError")}
        </p>
      )}
    </div>
  );
}
