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
  }
  return modules;
}

/** A user's saved choice for one module (`core.user_modules`). */
export type UserModuleSetting = { moduleId: string; enabled: boolean; position: number };

/**
 * The modules a user sees, in their order. Modules the user has never configured are enabled and go after the
 * configured ones, in registry order, so a newly installed app shows up without a migration. Settings for
 * modules that are no longer installed are ignored.
 */
export function resolveUserModules<T extends ModuleDefinition>(
  installed: readonly T[],
  settings: readonly UserModuleSetting[],
): T[] {
  const byId = new Map(settings.map((setting) => [setting.moduleId, setting]));
  return installed
    .map((definition, registryIndex) => ({
      definition,
      registryIndex,
      setting: byId.get(definition.id),
    }))
    .filter(({ setting }) => setting?.enabled ?? true)
    .sort(
      (a, b) =>
        (a.setting ? 0 : 1) - (b.setting ? 0 : 1) ||
        (a.setting?.position ?? 0) - (b.setting?.position ?? 0) ||
        a.registryIndex - b.registryIndex,
    )
    .map(({ definition }) => definition);
}
