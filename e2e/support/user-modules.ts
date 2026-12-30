import postgres from "postgres";

import { localSupabase } from "./local-supabase";

/**
 * Saves a user's choice for one app straight in `core.user_modules`, as Settings will (T-031). Uses the local
 * database only (`localSupabase` refuses anything else).
 */
export async function setUserModule(
  userId: string,
  moduleId: string,
  { enabled, position = 0 }: { enabled: boolean; position?: number },
) {
  const sql = postgres(localSupabase.dbUrl, { max: 1 });
  try {
    await sql`
      insert into core.user_modules (user_id, module_id, enabled, position)
      values (${userId}, ${moduleId}, ${enabled}, ${position})
      on conflict (user_id, module_id) do update set enabled = excluded.enabled, position = excluded.position
    `;
  } finally {
    await sql.end();
  }
}
