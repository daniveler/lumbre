import { cn } from "cn";
import { type ComponentProps, useId } from "react";

import { Label } from "@/components/ui/label";

/** Label + native select + error, styled like `Input` (see `core/ui/form-field.tsx`). */
export function SelectField({
  label,
  error,
  options,
  className,
  ...selectProps
}: Omit<ComponentProps<"select">, "id" | "children"> & {
  label: string;
  error?: string;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"
        {...selectProps}
      >
        {options.map(({ value, label: optionLabel }) => (
          <option key={value} value={value}>
            {optionLabel}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
