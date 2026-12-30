import { FlameIcon, HouseIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

import { LanguageMenu } from "./language-menu";
import type { NavItem } from "./nav";
import { NavGroup } from "./nav-group";
import { ThemeMenu } from "./theme-menu";

/**
 * Signed-in layout (ADR 0009): a sidebar that collapses to icons on desktop and becomes a drawer on mobile,
 * and a top bar with the sidebar toggle, language, theme and account menus.
 *
 * `defaultOpen` comes from the sidebar cookie so the first paint has the right width. `moduleNav` (the user's
 * apps, from the registry) and `accountMenu` are passed in: core does not know the modules, and both read the
 * session, so they stream in behind their own <Suspense>.
 */
export function AppShell({
  defaultOpen,
  moduleNav,
  accountMenu,
  children,
}: {
  defaultOpen: boolean;
  moduleNav: ReactNode;
  accountMenu: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("shell");
  const appName = useTranslations("common")("appName");
  const items: NavItem[] = [{ href: "/", label: t("nav.home"), icon: <HouseIcon /> }];

  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen={defaultOpen}
        labels={{
          toggle: t("sidebar.toggle"),
          mobileTitle: t("sidebar.mobileTitle"),
          mobileDescription: t("sidebar.mobileDescription"),
          close: t("sidebar.close"),
        }}
      >
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size="lg" tooltip={appName}>
                  <Link href="/">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <FlameIcon className="size-4" />
                    </span>
                    <span className="truncate text-base font-semibold">{appName}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <nav aria-label={t("nav.label")}>
              <NavGroup items={items} />
              {moduleNav}
            </nav>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>

        <SidebarInset>
          <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
            <SidebarTrigger className="-ml-1" />
            <div className="ml-auto flex items-center gap-1">
              <LanguageMenu />
              <ThemeMenu />
              {accountMenu}
            </div>
          </header>
          <div className="flex flex-1 flex-col p-4 md:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
