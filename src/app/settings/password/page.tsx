import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { getCurrentUser } from "@/core/auth/current-user";
import { needsCurrentPassword } from "@/core/auth/password-form";
import { AuthCard } from "@/core/auth/ui/auth-card";
import { NewPasswordForm } from "@/core/auth/ui/new-password-form";

/**
 * Change the password (from the account) or choose a new one (after a recovery link). Will sit inside
 * Settings once the shell exists (T-029, T-031).
 */
export default function PasswordPage() {
  const t = useTranslations("auth.newPassword");
  return (
    <Suspense fallback={<AuthCard title={t("title")}>{null}</AuthCard>}>
      <PasswordForm />
    </Suspense>
  );
}

async function PasswordForm() {
  const [user, t] = await Promise.all([getCurrentUser(), getTranslations("auth.newPassword")]);
  const requireCurrentPassword = needsCurrentPassword(user.authMethods);
  return (
    <AuthCard
      title={t("title")}
      description={t(requireCurrentPassword ? "description" : "descriptionAfterLink")}
    >
      <NewPasswordForm email={user.email} requireCurrentPassword={requireCurrentPassword} />
    </AuthCard>
  );
}
