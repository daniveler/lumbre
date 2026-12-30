"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/core/ui/form-field";

import { updatePassword } from "../actions";
import { initialNewPasswordState, MIN_PASSWORD_LENGTH } from "../form-state";

/**
 * Sets a new password. `requireCurrentPassword` only decides whether the field is shown; the action
 * recomputes it from the session, so hiding the field client-side changes nothing.
 */
export function NewPasswordForm({
  email,
  requireCurrentPassword,
}: {
  email: string | null;
  requireCurrentPassword: boolean;
}) {
  const t = useTranslations("auth.newPassword");
  const [state, formAction, pending] = useActionState(updatePassword, initialNewPasswordState);
  const { fieldErrors, formError } = state;
  const error = (field: keyof typeof fieldErrors) => {
    const code = fieldErrors[field];
    return code ? t(`errors.${code}`, { min: MIN_PASSWORD_LENGTH }) : undefined;
  };

  if (state.done) {
    return (
      <div className="flex flex-col gap-5">
        <p role="status">{t("done")}</p>
        <Button asChild className="w-full">
          <Link href="/">{t("goHome")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {/* Lets password managers attach the new password to the right account. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={email ?? ""}
        hidden
        readOnly
      />

      {requireCurrentPassword && (
        <FormField
          name="currentPassword"
          label={t("currentPassword")}
          type="password"
          autoComplete="current-password"
          autoFocus
          error={error("currentPassword")}
        />
      )}
      <FormField
        name="password"
        label={t("password")}
        type="password"
        autoComplete="new-password"
        autoFocus={!requireCurrentPassword}
        hint={t("passwordHint", { min: MIN_PASSWORD_LENGTH })}
        error={error("password")}
      />
      <FormField
        name="confirmPassword"
        label={t("confirmPassword")}
        type="password"
        autoComplete="new-password"
        error={error("confirmPassword")}
      />

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${formError}`)}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
