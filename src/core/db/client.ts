import "server-only";

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

/**
 * Server-only Drizzle client. Connects as the database owner, which bypasses RLS: every repository
 * must filter by the `userId` taken from the session, never from client input (ADR 0004).
 */
type Db = PostgresJsDatabase;

const globalForDb = globalThis as unknown as { lumbreDb?: Db };

function createDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  // `prepare: false` is required by Supabase's transaction pooler (Supavisor) on hosted projects.
  const client = postgres(url, { prepare: false, max: 5 });
  return drizzle({ client, casing: "snake_case" });
}

/** Returns a shared client (reused across hot reloads in development). */
export function getDb(): Db {
  globalForDb.lumbreDb ??= createDb();
  return globalForDb.lumbreDb;
}
