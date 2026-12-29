import { type ComponentProps, useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormFieldProps = Omit<ComponentProps<typeof Input>, "id" | "name"> & {
  name: string;
  label: string;
  /** Already translated error message; links it to the input for assistive technology. */
  error?: string;
  /** Already translated help text shown under the input. */
  hint?: string;
};

/**
 * Label + input + help text + error, wired with `aria-invalid` and `aria-describedby`.
 *
 * Ids come from `useId`, not from `name`: Next.js keeps recently visited pages in the DOM (hidden), so two
 * forms with a `password` field can coexist, and a shared id would point a label at both inputs.
 */
export function FormField({ name, label, error, hint, ...inputProps }: FormFieldProps) {
  const id = useId();
  const showHint = Boolean(hint) && !error;
  const hintId = showHint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {showHint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
