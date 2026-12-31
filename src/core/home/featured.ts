/**
 * Splits the user's enabled apps (in their order) into the featured one and the rest. `featuredId` is the app to
 * feature (T-038 decides it from the profile); if it is missing or not enabled, the first app is featured.
 */
export function splitFeatured<T extends { id: string }>(
  modules: readonly T[],
  featuredId?: string | null,
): { featured: T | null; others: T[] } {
  const featured = modules.find((module) => module.id === featuredId) ?? modules[0] ?? null;
  return { featured, others: modules.filter((module) => module !== featured) };
}

export type FeaturedAppSettings = {
  /** "Destacar la última app que has abierto" (on by default). */
  featureLastOpened: boolean;
  lastOpenedModuleId: string | null;
  /** "App destacada": used when the switch is off, or the last app opened cannot be used. */
  featuredModuleId: string | null;
};

/**
 * Which enabled app to feature (docs/specs/home-previews.md): the last one opened if the user wants that and it is
 * still enabled, else the selected one if it is enabled. `null` leaves it to the user's order (`splitFeatured`).
 */
export function pickFeaturedId(
  settings: FeaturedAppSettings,
  enabledIds: readonly string[],
): string | null {
  const usable = (id: string | null): id is string => id !== null && enabledIds.includes(id);
  if (settings.featureLastOpened && usable(settings.lastOpenedModuleId)) {
    return settings.lastOpenedModuleId;
  }
  return usable(settings.featuredModuleId) ? settings.featuredModuleId : null;
}
