"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { setLocale } from "@/core/i18n/actions";
import { languageName, locales } from "@/core/i18n/locale";

import { ChoiceGroup } from "./choice-group";

/** Language picker: saves it in the profile and the cookie; the page re-renders in the new language. */
export function LanguageSetting() {
  const t = useTranslations("settings");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <ChoiceGroup
        name="locale"
        label={t("language.title")}
        value={locale}
        disabled={pending}
        choices={locales.map((option) => ({
          value: option,
          label: languageName(option),
          lang: option,
        }))}
        onChange={(value) =>
          startTransition(async () => {
            try {
              setFailed(!(await setLocale(value)).ok);
            } catch {
              setFailed(true);
            }
          })
        }
      />
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("saveError")}
        </p>
      )}
    </div>
  );
}
