import { BookOpenIcon } from "lucide-react";

import type { ModuleDefinition } from "@/core/modules/types";

/** Reading (Lecturas): the user's library, readings, notes and recommendations. */
export const readingModule = {
  id: "reading",
  icon: BookOpenIcon,
  basePath: "/apps/reading",
  settingsPath: "/apps/reading/settings",
  requiresMfa: false,
  messages: {
    es: () => import("./i18n/es.json"),
    en: () => import("./i18n/en.json"),
  },
  preview: {
    // Loaded on demand: the slides read the database, and this definition is also imported by the shell.
    getSlides: async (context) => (await import("./preview/slides")).getReadingSlides(context),
  },
} as const satisfies ModuleDefinition;
