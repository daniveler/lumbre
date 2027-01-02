"use client";

import { ArrowDownIcon, ArrowUpIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ModuleChoice } from "@/core/modules/registry-rules";

import type { SaveResult } from "../form-state";

export type ModuleSettingsItem = ModuleChoice & {
  /** Translated module name. */
  label: string;
  icon: ReactNode;
  /** The app's own settings page, if it has one. */
  settingsPath?: string;
};

/**
 * Settings → Apps: enable or disable each app and change their order. Every change is saved at once (the list
 * is sent whole, so the server can check it) and rolled back if saving fails. An enabled app with its own settings
 * links to them.
 */
export function ModuleSettings({
  items: initialItems,
  save,
}: {
  items: ModuleSettingsItem[];
  /** Server Action from the registry, which knows the installed modules. */
  save: (choices: ModuleChoice[]) => Promise<SaveResult>;
}) {
  const t = useTranslations("settings.apps");
  const [items, setItems] = useState(initialItems);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function update(next: ModuleSettingsItem[]) {
    const previous = items;
    setItems(next);
    setFailed(false);
    startTransition(async () => {
      const result = await save(next.map(({ moduleId, enabled }) => ({ moduleId, enabled })));
      if (!result.ok) {
        setItems(previous);
        setFailed(true);
      }
    });
  }

  function move(from: number, to: number) {
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    update(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y rounded-lg border">
        {items.map((item, index) => {
          const switchId = `module-${item.moduleId}`;
          return (
            <li key={item.moduleId} className="flex items-center gap-3 px-3 py-2">
              <span aria-hidden className="text-muted-foreground [&_svg]:size-4">
                {item.icon}
              </span>
              <Label htmlFor={switchId} className="flex-1 font-normal">
                {item.label}
              </Label>
              {item.settingsPath && item.enabled && (
                <Button
                  asChild
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("settingsOf", { name: item.label })}
                  title={t("settingsOf", { name: item.label })}
                >
                  <Link href={item.settingsPath}>
                    <SettingsIcon />
                  </Link>
                </Button>
              )}
              <Switch
                id={switchId}
                checked={item.enabled}
                disabled={pending}
                onCheckedChange={(enabled) =>
                  update(items.map((other) => (other === item ? { ...item, enabled } : other)))
                }
              />
              <div className="flex">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("moveUp", { name: item.label })}
                  title={t("moveUp", { name: item.label })}
                  disabled={pending || index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("moveDown", { name: item.label })}
                  title={t("moveDown", { name: item.label })}
                  disabled={pending || index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <ArrowDownIcon />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("errors.unexpected")}
        </p>
      )}
    </div>
  );
}
