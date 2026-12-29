import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { parseEmailLink } from "@/core/auth/password-form";
import { AuthCard } from "@/core/auth/ui/auth-card";
import { ConfirmLinkForm, LinkError } from "@/core/auth/ui/confirm-link-form";

/**
 * Landing page of the links in Auth emails (`supabase/templates`). It never spends the token on load:
 * the user confirms with a button (see `ConfirmLinkForm`).
 */
export default function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  const t = useTranslations("common");
  return (
    <Suspense fallback={<AuthCard title={t("appName")}>{null}</AuthCard>}>
      <ConfirmLink searchParams={searchParams} />
    </Suspense>
  );
}

async function ConfirmLink({ searchParams }: Pick<PageProps<"/auth/confirm">, "searchParams">) {
  const [params, t] = await Promise.all([searchParams, getTranslations("auth.confirm")]);
  const link = parseEmailLink(params);

  if (!link) {
    return (
      <AuthCard title={t("invalidTitle")}>
        <LinkError error="invalidLink" />
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t(`${link.type}.title`)} description={t(`${link.type}.description`)}>
      <ConfirmLinkForm link={link} />
    </AuthCard>
  );
}
