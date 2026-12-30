"use client";

import { FlameIcon } from "lucide-react";
import Link from "next/link";

import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";

/** App logo and name at the top of the sidebar. Goes home and, on phones, closes the drawer like any link. */
export function SidebarBrandLink({ appName }: { appName: string }) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarMenuButton asChild size="lg" tooltip={appName}>
      <Link
        href="/"
        onClick={() => {
          if (isMobile) setOpenMobile(false);
        }}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <FlameIcon className="size-4" />
        </span>
        <span className="truncate text-base font-semibold">{appName}</span>
      </Link>
    </SidebarMenuButton>
  );
}
