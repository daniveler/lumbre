import type { Locale } from "./locale";
import type { Messages } from "./merge-messages";

const loaders: Record<Locale, () => Promise<{ default: Messages }>> = {
  es: () => import("./messages/es.json"),
  en: () => import("./messages/en.json"),
};

export async function loadCoreMessages(locale: Locale): Promise<Messages> {
  return (await loaders[locale]()).default;
}
