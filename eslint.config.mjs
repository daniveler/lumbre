import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";
import prettier from "eslint-config-prettier/flat";

/**
 * Architecture boundaries (see docs/adr/0001-modular-monolith.md):
 * - app (routes)   → may import anything; route files stay thin.
 * - registry       → wires modules into the app; imports modules and core.
 * - module         → core, components, lib and files of the SAME module only.
 * - core           → core, components, lib. Never modules or the registry.
 * - components/lib → shared UI primitives and helpers.
 */
const boundariesConfig = {
  files: ["src/**/*.{ts,tsx}"],
  plugins: { boundaries },
  settings: {
    "import/resolver": { typescript: { alwaysTryTypes: true } },
    "boundaries/elements": [
      { type: "app", pattern: "src/app" },
      { type: "registry", pattern: "src/registry" },
      { type: "module", pattern: "src/modules/*", capture: ["name"] },
      { type: "core", pattern: "src/core" },
      { type: "components", pattern: "src/components" },
      { type: "lib", pattern: "src/lib" },
    ],
  },
  rules: {
    "boundaries/dependencies": [
      2,
      {
        default: "disallow",
        policies: [
          {
            from: { element: { type: "app" } },
            allow: {
              to: {
                element: { types: ["app", "registry", "module", "core", "components", "lib"] },
              },
            },
          },
          {
            from: { element: { type: "registry" } },
            allow: { to: { element: { types: ["registry", "module", "core"] } } },
          },
          {
            from: { element: { type: "module" } },
            allow: { to: { element: { types: ["core", "components", "lib"] } } },
          },
          {
            from: { element: { type: "module" } },
            allow: {
              to: {
                element: { type: "module", captured: { name: "{{ from.element.captured.name }}" } },
              },
            },
          },
          {
            from: { element: { type: "core" } },
            allow: { to: { element: { types: ["core", "components", "lib"] } } },
          },
          {
            from: { element: { type: "components" } },
            allow: { to: { element: { types: ["components", "lib"] } } },
          },
          {
            from: { element: { type: "lib" } },
            allow: { to: { element: { type: "lib" } } },
          },
        ],
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  boundariesConfig,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "supabase/**",
  ]),
]);

export default eslintConfig;
