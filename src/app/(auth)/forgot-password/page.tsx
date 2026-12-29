import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";

import { authEmailLinksEnabled } from "@/core/auth/email-links";
import { AuthCard } from "@/core/auth/ui/auth-card";
import { ForgotPasswordForm } from "@/core/auth/ui/forgot-password-form";

export default function ForgotPasswordPage() {
  // Without custom SMTP the hosted projects cannot send our reset email (see `authEmailLinksEnabled`).
  if (!authEmailLinksEnabled()) notFound();
  const t = useTranslations("auth.forgotPassword");
  return (
    <AuthCard title={t("title")} description={t("description")}>
      <ForgotPasswordForm />
    </AuthCard>
  );
}
