import { type ComponentProps, useId } from "react";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Label + textarea + hint + error, wired like `core/ui/form-field.tsx`. */
export function TextareaField({
  label,
  error,
  hint,
  ...props
}: Omit<ComponentProps<typeof Textarea>, "id"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
}) {
  const id = useId();
  const showHint = Boolean(hint) && !error;
  const describedBy = [error && `${id}-error`, showHint && `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      />
      {showHint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
