import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

/**
 * URL and admin key of the local Supabase stack (`pnpm db:start`). Read from `supabase status` instead of being
 * written in the repo: the values are the same on every machine, but secret scanners rightly flag admin keys.
 */
function localSupabase(): { url: string; secretKey: string } {
  const status = execSync("pnpm exec supabase status -o env", { encoding: "utf8" });
  const read = (name: string) => status.match(new RegExp(`^${name}="(.+)"$`, "m"))?.[1];
  const url = read("API_URL");
  const secretKey = read("SECRET_KEY");
  if (!url || !secretKey) {
    throw new Error("Could not read the local Supabase stack. Is it running? (pnpm db:start)");
  }
  return { url, secretKey };
}

const { url, secretKey } = localSupabase();

// Tests create and delete users with an admin key: never let them touch a hosted project.
const { hostname } = new URL(url);
if (hostname !== "127.0.0.1" && hostname !== "localhost") {
  throw new Error(`E2E tests only run against the local Supabase stack, not ${url}`);
}

const admin = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export type TestUser = { id: string; email: string; password: string };

/** Creates a confirmed user with a unique email, as an accepted invitation would leave it. */
export async function createTestUser(): Promise<TestUser> {
  const email = `e2e-${randomUUID()}@example.test`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) {
    throw error;
  }
  return { id: data.user.id, email, password };
}

export async function deleteTestUser(user: TestUser): Promise<void> {
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    throw error;
  }
}
