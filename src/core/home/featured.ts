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
