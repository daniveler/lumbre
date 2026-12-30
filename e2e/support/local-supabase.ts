import { execSync } from "node:child_process";

/**
 * URLs (API, Mailpit, Postgres) and admin key of the local Supabase stack (`pnpm db:start`), read from `supabase status` instead of
 * being written in the repo: the values are the same on every machine, but secret scanners rightly flag
 * admin keys. Refuses anything that is not local, so tests can never touch a hosted project.
 */
function readLocalSupabase() {
  const status = execSync("pnpm exec supabase status -o env", { encoding: "utf8" });
  const read = (name: string) => {
    const value = status.match(new RegExp(`^${name}="(.+)"$`, "m"))?.[1];
    if (!value) {
      throw new Error(
        `Could not read ${name} from the local Supabase stack. Is it running? (pnpm db:start)`,
      );
    }
    return value;
  };

  const local = {
    url: read("API_URL"),
    secretKey: read("SECRET_KEY"),
    mailpitUrl: read("MAILPIT_URL"),
    dbUrl: read("DB_URL"),
  };
  for (const url of [local.url, local.mailpitUrl, local.dbUrl]) {
    const { hostname } = new URL(url);
    if (hostname !== "127.0.0.1" && hostname !== "localhost") {
      throw new Error(`E2E tests only run against the local Supabase stack, not ${url}`);
    }
  }
  return local;
}

export const localSupabase = readLocalSupabase();
