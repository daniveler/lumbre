"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { confirmEmailLink } from "../actions";
import type { ConfirmLinkError, EmailLink } from "../form-state";

/**
 * One button that spends the email link's one-time token. Shown instead of verifying on page load so that
 * mail scanners, which open links but do not press buttons, cannot use the token up.
 */
export function ConfirmLinkForm({ link }: { link: EmailLink }) {
  const t = useTranslations("auth.confirm");
  const [error, formAction, pending] = useActionState(confirmEmailLink, null);

  if (error) {
    return <LinkError error={error} />;
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="token_hash" value={link.tokenHash} />
      <input type="hidden" name="type" value={link.type} />
      <input type="hidden" name="next" value={link.next} />
      <Button type="submit" disabled={pending} autoFocus className="w-full">
        {pending ? t("submitting") : t(`${link.type}.submit`)}
      </Button>
    </form>
  );
}

/** What to do when a link cannot be used: in every case, ask for a new one. */
export function LinkError({ error }: { error: ConfirmLinkError }) {
  const t = useTranslations("auth.confirm");
  return (
    <div className="flex flex-col gap-5">
      <p role="alert" className="text-sm text-destructive">
        {t(`errors.${error}`)}
      </p>
      <Button asChild variant="outline" className="w-full">
        <Link href="/forgot-password">{t("requestNewLink")}</Link>
      </Button>
    </div>
  );
}
