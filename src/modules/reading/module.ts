import { BookOpenIcon } from "lucide-react";

import type { ModuleDefinition } from "@/core/modules/types";

/** Reading (Lecturas): the user's library, readings, notes and recommendations. */
export const readingModule = {
  id: "reading",
  icon: BookOpenIcon,
  basePath: "/apps/reading",
  requiresMfa: false,
  messages: {
    es: () => import("./i18n/es.json"),
    en: () => import("./i18n/en.json"),
  },
} as const satisfies ModuleDefinition;
