import type { Messages } from "./merge-messages";

/** Flattens a messages tree into sorted dotted keys (`auth.login.subtitle`). Used to compare locales. */
export function messageKeys(messages: Messages, prefix = ""): string[] {
  return Object.entries(messages)
    .flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return value !== null && typeof value === "object"
        ? messageKeys(value as Messages, path)
        : [path];
    })
    .sort();
}
