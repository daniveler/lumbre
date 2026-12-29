export type Messages = Record<string, unknown>;

export type ModuleMessages = {
  moduleId: string;
  messages: Messages;
};

/**
 * Combines core messages with each module's messages, namespaced by module id (`t("reading.title")`).
 * Throws on a clash so a module can never overwrite core strings or another module's.
 */
export function mergeMessages(core: Messages, modules: readonly ModuleMessages[]): Messages {
  const merged: Messages = { ...core };
  for (const { moduleId, messages } of modules) {
    if (moduleId in merged) {
      throw new Error(`Message namespace "${moduleId}" is already in use.`);
    }
    merged[moduleId] = messages;
  }
  return merged;
}
