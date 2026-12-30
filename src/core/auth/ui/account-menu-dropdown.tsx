"use client";

import { KeyRoundIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ComponentProps, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { signOut } from "../actions";

export function AccountMenuDropdown({ email }: { email: string | null }) {
  const t = useTranslations("auth.account");
  const tNav = useTranslations("shell.nav");
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <AccountMenuButton initial={email?.charAt(0).toUpperCase() ?? ""} disabled={pending} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
          {t("signedInAs", { email: email ?? "—" })}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <SettingsIcon />
            {tNav("settings")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/password">
            <KeyRoundIcon />
            {t("changePassword")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            startTransition(async () => {
              await signOut();
            })
          }
        >
          <LogOutIcon />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Round button with the email's initial. Forwards props so it can act as the menu trigger. */
export function AccountMenuButton({
  initial,
  ...props
}: { initial: string } & ComponentProps<typeof Button>) {
  const t = useTranslations("shell.account");
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="rounded-full"
      aria-label={t("label")}
      title={t("label")}
      {...props}
    >
      <span
        aria-hidden
        className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
      >
        {initial}
      </span>
    </Button>
  );
}
