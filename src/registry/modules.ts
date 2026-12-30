import { assertValidModules } from "@/core/modules/registry-rules";
import { readingModule } from "@/modules/reading/module";

/**
 * Every installed app, in default order. Adding an app = adding its definition here (ADR 0006); the shell,
 * the home and the message catalogs pick it up from this list.
 */
export const installedModules = assertValidModules([readingModule]);

export type InstalledModule = (typeof installedModules)[number];
export type ModuleId = InstalledModule["id"];
