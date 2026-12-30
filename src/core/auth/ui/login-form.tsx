"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/core/ui/form-field";

import { signIn } from "../actions";
import { initialLoginState } from "../form-state";

/**
 * Email/password sign-in form. Validation runs on the server (`noValidate`), so every message comes
 * from our catalogs in the user's language instead of the browser's.
 *
 * `nextField` is the hidden `next` input. It depends on the URL (request data), so the page streams it in
 * on its own: the inputs stay mounted and keep what the user typed. Without it, the action goes to `/`.
 */
export function LoginForm({
  nextField,
  showForgotPassword,
}: {
  nextField?: ReactNode;
  showForgotPassword: boolean;
}) {
  const t = useTranslations("auth.login");
  const [state, formAction, pending] = useActionState(signIn, initialLoginState);
  const { fieldErrors, formError } = state;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {nextField}

      <FormField
        name="email"
        label={t("email")}
        type="email"
        autoComplete="username"
        inputMode="email"
        autoFocus
        defaultValue={state.email}
        error={fieldErrors.email && t(`errors.${fieldErrors.email}`)}
      />
      <FormField
        name="password"
        label={t("password")}
        type="password"
        autoComplete="current-password"
        error={fieldErrors.password && t(`errors.${fieldErrors.password}`)}
      />

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${formError}`)}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("submitting") : t("submit")}
      </Button>

      {showForgotPassword && (
        <Link
          href="/forgot-password"
          className="self-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {t("forgotPassword")}
        </Link>
      )}
    </form>
  );
}
