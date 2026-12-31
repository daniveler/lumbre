import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/registry/i18n-request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // "Añadir libro" uploads a cover (up to 2 MB) with the form; the default limit is 1 MB.
    serverActions: { bodySizeLimit: "3mb" },
    // Every page reads the signed-in user's profile for its language (ADR 0008), so none can render an instant
    // shell and the default dev-only validation warned on every page. Validate only the segments that opt in
    // with `export const instant = true` (e.g. a future page that must navigate instantly).
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
