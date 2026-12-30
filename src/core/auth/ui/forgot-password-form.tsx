"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/core/ui/form-field";

import { requestPasswordReset } from "../actions";
import { initialForgotPasswordState } from "../form-state";

export function ForgotPasswordForm() {
  const t = useTranslations("auth.forgotPassword");
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialForgotPasswordState,
  );

  if (state.sent) {
    return (
      <div className="flex flex-col gap-5">
        <p role="status">{t("sent", { email: state.email })}</p>
        <BackToLogin label={t("backToLogin")} />
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormField
        name="email"
        label={t("email")}
        type="email"
        autoComplete="username"
        inputMode="email"
        autoFocus
        defaultValue={state.email}
        error={state.fieldError ? t(`errors.${state.fieldError}`) : undefined}
      />

      {state.formError && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${state.formError}`)}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("submitting") : t("submit")}
      </Button>
      <BackToLogin label={t("backToLogin")} />
    </form>
  );
}

function BackToLogin({ label }: { label: string }) {
  return (
    <Link
      href="/login"
      className="self-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
    >
      {label}
    </Link>
  );
}
