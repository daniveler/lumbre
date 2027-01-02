import type { ModuleDefinition } from "./types";

const MODULE_ID = /^[a-z][a-z0-9-]*$/;

/**
 * Checks the list of installed modules once, when the registry loads, so a bad definition fails at start-up
 * (and in the unit tests) instead of showing up as a broken link or a missing translation.
 */
export function assertValidModules<T extends ModuleDefinition>(
  modules: readonly T[],
): readonly T[] {
  const seen = new Set<string>();
  for (const definition of modules) {
    if (!MODULE_ID.test(definition.id)) {
      throw new Error(`Module id "${definition.id}" must be lowercase letters, digits and dashes.`);
    }
    if (seen.has(definition.id)) {
      throw new Error(`Module id "${definition.id}" is registered twice.`);
    }
    seen.add(definition.id);
    if (definition.basePath !== `/apps/${definition.id}`) {
      throw new Error(`Module "${definition.id}" must live at /apps/${definition.id}.`);
    }
    if (
      definition.settingsPath !== undefined &&
      !definition.settingsPath.startsWith(`${definition.basePath}/`)
    ) {
      throw new Error(
        `Module "${definition.id}" must keep its settings under ${definition.basePath}.`,
      );
    }
  }
  return modules;
}

/** A user's saved choice for one module (`core.user_modules`). */
export type UserModuleSetting = { moduleId: string; enabled: boolean; position: number };

/**
 * Every installed module with the user's choice, in the user's order: configured modules by `position`, then
 * the ones the user never configured (enabled), in registry order, so a newly installed app shows up without a
 * migration. Settings for modules that are no longer installed are ignored.
 */
export function orderUserModules<T extends ModuleDefinition>(
  installed: readonly T[],
  settings: readonly UserModuleSetting[],
): { definition: T; enabled: boolean }[] {
  const byId = new Map(settings.map((setting) => [setting.moduleId, setting]));
  return installed
    .map((definition, registryIndex) => ({
      definition,
      registryIndex,
      setting: byId.get(definition.id),
    }))
    .sort(
      (a, b) =>
        (a.setting ? 0 : 1) - (b.setting ? 0 : 1) ||
        (a.setting?.position ?? 0) - (b.setting?.position ?? 0) ||
        a.registryIndex - b.registryIndex,
    )
    .map(({ definition, setting }) => ({ definition, enabled: setting?.enabled ?? true }));
}

/** The modules a user sees (sidebar, home): the enabled ones, in their order. */
export function resolveUserModules<T extends ModuleDefinition>(
  installed: readonly T[],
  settings: readonly UserModuleSetting[],
): T[] {
  return orderUserModules(installed, settings)
    .filter(({ enabled }) => enabled)
    .map(({ definition }) => definition);
}

/** One row of the Settings "Apps" list, as the client sends it (in the order the user wants). */
export type ModuleChoice = { moduleId: string; enabled: boolean };

/**
 * Turns the Settings list into rows for `core.user_modules`. The list must contain every installed module
 * exactly once (anything else is a tampered or stale request); its order becomes `position`.
 */
export function toUserModuleSettings(
  installedIds: readonly string[],
  choices: unknown,
): UserModuleSetting[] | null {
  if (!Array.isArray(choices) || choices.length !== installedIds.length) {
    return null;
  }
  const seen = new Set<string>();
  const settings: UserModuleSetting[] = [];
  for (const [position, choice] of choices.entries()) {
    if (
      typeof choice !== "object" ||
      choice === null ||
      typeof (choice as ModuleChoice).moduleId !== "string" ||
      typeof (choice as ModuleChoice).enabled !== "boolean"
    ) {
      return null;
    }
    const { moduleId, enabled } = choice as ModuleChoice;
    if (!installedIds.includes(moduleId) || seen.has(moduleId)) {
      return null;
    }
    seen.add(moduleId);
    settings.push({ moduleId, enabled, position });
  }
  return settings;
}
