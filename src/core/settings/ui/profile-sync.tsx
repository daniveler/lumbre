import { getCurrentUser } from "@/core/auth/current-user";

import { getProfileSettings } from "../profile";
import { ThemeSync } from "./theme-sync";

/**
 * Brings this browser in line with the preferences saved in the profile. Rendered once by the shell, inside
 * <Suspense> (it reads the session and the database). The language is synced at sign-in (cookie).
 */
export async function ProfileSync() {
  const user = await getCurrentUser();
  const { theme } = await getProfileSettings(user.id);
  return <ThemeSync saved={theme} />;
}
