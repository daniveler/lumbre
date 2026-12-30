"use client";

import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export type Choice = { value: string; label: string; icon?: ReactNode; lang?: string };

/** A row of radio buttons with visible labels, used for theme and language. */
export function ChoiceGroup({
  name,
  label,
  value,
  choices,
  disabled,
  onChange,
}: {
  name: string;
  /** Accessible name of the group (the section title). */
  label: string;
  value: string;
  choices: readonly Choice[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      name={name}
      aria-label={label}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      className="flex flex-wrap gap-2"
    >
      {choices.map((choice) => {
        const id = `${name}-${choice.value}`;
        return (
          <Label
            key={choice.value}
            htmlFor={id}
            lang={choice.lang}
            className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-normal has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent [&_svg]:size-4"
          >
            <RadioGroupItem id={id} value={choice.value} />
            {choice.icon}
            {choice.label}
          </Label>
        );
      })}
    </RadioGroup>
  );
}
