import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { Locale } from "@/core/i18n/locale";
import type { Messages } from "@/core/i18n/merge-messages";

/**
 * Contract every app (module) implements so the shell and the home can show it without knowing it (ADR 0006).
 * Modules export one definition from `src/modules/<id>/module.ts`; `src/registry/modules.ts` lists them.
 */
export type ModuleDefinition = {
  /**
   * Lowercase id (`reading`). It is also the module's folder, its message namespace (`t("reading.…")`) and its
   * URL segment, so `basePath` must be `/apps/<id>`.
   */
  id: string;
  /** Sidebar icon. The name comes from the `name` key of the module's catalog (`t("<id>.name")`). */
  icon: LucideIcon;
  basePath: `/apps/${string}`;
  /**
   * The app's own settings page, if it has one (under `basePath`). The app header links to it with a gear, and
   * Settings → Apps links to it next to the app (T-054).
   */
  settingsPath?: `/apps/${string}/${string}`;
  /** Finance apps: signing in needs a second factor while the user has one of these enabled (T-102). */
  requiresMfa: boolean;
  /** Message catalogs (`src/modules/<id>/i18n/<locale>.json`), merged under the module id. */
  messages: Record<Locale, () => Promise<{ default: Messages }>>;
  /** Home preview (T-035). */
  preview?: ModulePreview;
  /** Versioned export/import of the user's data (T-053, T-101). */
  dataPort?: ModuleDataPort;
};

/** What a module receives from the shell: always the signed-in user's id, never input from the client. */
export type ModuleContext = { userId: string; locale: Locale };

export type ModulePreview = {
  /**
   * Slides for the home carousel, rendered on the server. Returning rendered content (instead of data plus a
   * component) keeps each module's slide types private to the module.
   */
  getSlides(context: ModuleContext): Promise<PreviewSlide[]>;
};

export type PreviewSlide = {
  /** Stable within the module, e.g. `currently-reading`. */
  key: string;
  /** Translated, for assistive technology and the carousel dots. */
  label: string;
  content: ReactNode;
};

export type ModuleDataPort = {
  export(context: ModuleContext): Promise<VersionedExport>;
  import(context: ModuleContext, data: VersionedExport): Promise<ImportReport>;
};

export type VersionedExport = {
  moduleId: string;
  /** Format version of `data`, so old exports can still be imported. */
  version: number;
  exportedAt: string;
  data: unknown;
};

export type ImportReport = {
  created: number;
  updated: number;
  skipped: number;
  /** Translatable codes, not free text. */
  warnings: string[];
};
