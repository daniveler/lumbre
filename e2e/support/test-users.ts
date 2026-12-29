import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { localSupabase } from "./local-supabase";

const admin = createClient(localSupabase.url, localSupabase.secretKey, {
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
