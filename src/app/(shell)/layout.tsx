import { cookies } from "next/headers";
import { type ReactNode, Suspense } from "react";

import { isSidebarOpen, SIDEBAR_COOKIE_NAME } from "@/components/ui/sidebar-state";
import { AccountMenu, AccountMenuPlaceholder } from "@/core/auth/ui/account-menu";
import { AppShell } from "@/core/ui/shell/app-shell";

/** Every signed-in page lives in the shell; `proxy.ts` already sends visitors without a session to /login. */
export default async function ShellLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  return (
    <AppShell
      defaultOpen={isSidebarOpen(cookieStore.get(SIDEBAR_COOKIE_NAME)?.value)}
      accountMenu={
        <Suspense fallback={<AccountMenuPlaceholder />}>
          <AccountMenu />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
