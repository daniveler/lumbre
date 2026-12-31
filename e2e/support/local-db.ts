import postgres from "postgres";

import { localSupabase } from "./local-supabase";

/** Runs queries against the local database only (`localSupabase` refuses anything else). */
export async function withLocalDb<T>(run: (sql: postgres.Sql) => Promise<T>): Promise<T> {
  const sql = postgres(localSupabase.dbUrl, { max: 1 });
  try {
    return await run(sql);
  } finally {
    await sql.end();
  }
}

/** Saves a user's choice for one app straight in `core.user_modules`, as Settings does. */
export async function setUserModule(
  userId: string,
  moduleId: string,
  { enabled, position = 0 }: { enabled: boolean; position?: number },
) {
  await withLocalDb(
    (sql) => sql`
      insert into core.user_modules (user_id, module_id, enabled, position)
      values (${userId}, ${moduleId}, ${enabled}, ${position})
      on conflict (user_id, module_id) do update set enabled = excluded.enabled, position = excluded.position
    `,
  );
}

/** The theme saved in the user's profile (saving from the UI runs in the background). */
export async function savedTheme(userId: string): Promise<string | undefined> {
  const rows = await withLocalDb(
    (sql) => sql<{ theme: string }[]>`select theme from core.profiles where user_id = ${userId}`,
  );
  return rows[0]?.theme;
}

/** Sets the language saved in the user's profile, which wins once they are signed in. */
export async function setProfileLocale(userId: string, locale: "es" | "en") {
  await withLocalDb(
    (sql) => sql`update core.profiles set locale = ${locale} where user_id = ${userId}`,
  );
}

/** The home's featured-app columns of the user's profile (saving from the UI and `after` run in the background). */
export async function featuredAppSettings(userId: string) {
  const [row] = await withLocalDb(
    (sql) => sql<
      {
        featureLastOpened: boolean;
        featuredModuleId: string | null;
        lastOpenedModuleId: string | null;
      }[]
    >`
      select feature_last_opened as "featureLastOpened", featured_module_id as "featuredModuleId",
             last_opened_module_id as "lastOpenedModuleId"
      from core.profiles where user_id = ${userId}
    `,
  );
  return row;
}

export type SeedBook = {
  title: string;
  authors: string[];
  genres?: string[];
  synopsis?: string;
  acquisition?: "bought" | "borrowed" | "library" | "wanted";
  priority?: "high" | "medium" | "low";
  seriesName?: string;
  seriesNumber?: number;
  lastActivityAt?: string;
  readings?: {
    startedOn?: string;
    endedOn?: string;
    outcome?: "finished" | "abandoned";
    rating?: number;
  }[];
};

/** Puts books (and their readings) straight into the user's library, as "Añadir libro" would. */
export async function seedBooks(userId: string, books: SeedBook[]): Promise<string[]> {
  return withLocalDb(async (sql) => {
    const ids: string[] = [];
    for (const book of books) {
      const [row] = await sql<{ id: string }[]>`
        insert into reading.books (user_id, title, authors, genres, synopsis, source, acquisition, priority,
                                   series_name, series_number, series_confirmed, last_activity_at)
        values (${userId}, ${book.title}, ${book.authors}, ${book.genres ?? []}, ${book.synopsis ?? null}, 'manual',
                ${book.acquisition ?? "bought"}, ${book.priority ?? "medium"}, ${book.seriesName ?? null},
                ${book.seriesNumber ?? null}, ${book.seriesName !== undefined},
                ${book.lastActivityAt ?? new Date().toISOString()})
        returning id
      `;
      for (const reading of book.readings ?? []) {
        await sql`
          insert into reading.readings (user_id, book_id, started_on, ended_on, outcome, rating)
          values (${userId}, ${row!.id}, ${reading.startedOn ?? null}, ${reading.endedOn ?? null},
                  ${reading.outcome ?? null}, ${reading.rating ?? null})
        `;
      }
      ids.push(row!.id);
    }
    return ids;
  });
}
