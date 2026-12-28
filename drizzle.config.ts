import { defineConfig } from "drizzle-kit";

/**
 * Drizzle owns the schema (TypeScript) and generates SQL migrations; the Supabase CLI applies them
 * (`supabase db reset` locally, `supabase db push` on hosted projects). See docs/adr/0004.
 *
 * Each module declares its tables in its own Postgres schema: src/modules/<name>/db/schema.ts.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/core/db/schema.ts", "./src/modules/*/db/schema.ts"],
  out: "./supabase/migrations",
  migrations: { prefix: "supabase" },
  schemaFilter: ["core", "reading"],
  casing: "snake_case",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  },
  strict: true,
  verbose: true,
});
