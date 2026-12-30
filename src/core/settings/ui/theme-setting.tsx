"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useState, useTransition } from "react";

import type { Theme } from "@/core/db/constants";
import { useIsClient } from "@/lib/use-is-client";

import { saveTheme } from "../actions";
import { ChoiceGroup } from "./choice-group";
import { chooseTheme } from "./theme-choice";

/**
 * Theme picker. Applies the theme at once (next-themes) and saves it in the profile. Until hydration it shows
 * the saved value, so the server and the client render the same markup.
 */
export function ThemeSetting({ saved }: { saved: Theme }) {
  const t = useTranslations();
  const { theme, setTheme } = useTheme();
  const isClient = useIsClient();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <ChoiceGroup
        name="theme"
        label={t("settings.appearance.title")}
        value={(isClient && theme) || saved}
        disabled={pending}
        choices={[
          { value: "light", label: t("shell.theme.light"), icon: <SunIcon /> },
          { value: "dark", label: t("shell.theme.dark"), icon: <MoonIcon /> },
          { value: "system", label: t("shell.theme.system"), icon: <MonitorIcon /> },
        ]}
        onChange={(value) => {
          chooseTheme(setTheme, value);
          startTransition(async () => {
            const result = await saveTheme(value);
            setFailed(!result.ok);
          });
        }}
      />
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("settings.saveError")}
        </p>
      )}
    </div>
  );
}
