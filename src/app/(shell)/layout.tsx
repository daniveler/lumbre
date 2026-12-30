import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";

import { isSidebarOpen, SIDEBAR_COOKIE_NAME } from "@/components/ui/sidebar-state";
import { AccountMenu, AccountMenuPlaceholder } from "@/core/auth/ui/account-menu";
import { ProfileSync } from "@/core/settings/ui/profile-sync";
import { AppShell } from "@/core/ui/shell/app-shell";
import { NavGroupSkeleton } from "@/core/ui/shell/nav-group";
import { ModuleNav } from "@/registry/module-nav";

/** Every signed-in page lives in the shell; `proxy.ts` already sends visitors without a session to /login. */
export default async function ShellLayout({ children }: { children: ReactNode }) {
  const [cookieStore, t] = await Promise.all([cookies(), getTranslations("shell.nav")]);
  return (
    <AppShell
      defaultOpen={isSidebarOpen(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)}
      moduleNav={
        <Suspense fallback={<NavGroupSkeleton label={t("apps")} />}>
          <ModuleNav />
        </Suspense>
      }
      accountMenu={
        <Suspense fallback={<AccountMenuPlaceholder />}>
          <AccountMenu />
        </Suspense>
      }
      profileSync={
        <Suspense>
          <ProfileSync />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
