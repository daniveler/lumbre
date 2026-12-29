import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";

import type { Locale } from "@/core/i18n/locale";
import en from "@/core/i18n/messages/en.json";
import es from "@/core/i18n/messages/es.json";

const catalogs = { es, en };

/** Renders a component with the core messages of `locale` (Spanish by default). */
export function renderWithIntl(
  ui: ReactElement,
  { locale = "es", ...options }: RenderOptions & { locale?: Locale } = {},
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={catalogs[locale]} timeZone="Europe/Madrid">
      {ui}
    </NextIntlClientProvider>,
    options,
  );
}
