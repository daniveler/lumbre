import { afterEach, describe, expect, it, vi } from "vitest";

import type { ModuleContext, ModulePreview } from "@/core/modules/types";

import { loadSlides } from "./load-slides";

const context: ModuleContext = { userId: "user-1", locale: "es" };
const slide = (key: string) => ({ key, label: key, content: key });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("loadSlides", () => {
  it("returns the app's slides, asking with the signed-in user's context", async () => {
    const getSlides = vi.fn().mockResolvedValue([slide("now"), slide("last")]);
    await expect(loadSlides("reading", { getSlides }, context)).resolves.toEqual({
      status: "ready",
      slides: [slide("now"), slide("last")],
    });
    expect(getSlides).toHaveBeenCalledWith(context);
  });

  it("is empty for an app without a preview or without slides", async () => {
    await expect(loadSlides("reading", undefined, context)).resolves.toEqual({ status: "empty" });
    await expect(loadSlides("reading", { getSlides: async () => [] }, context)).resolves.toEqual({
      status: "empty",
    });
  });

  it("keeps the first of slides that repeat a key", async () => {
    const preview: ModulePreview = { getSlides: async () => [slide("a"), slide("a"), slide("b")] };
    await expect(loadSlides("reading", preview, context)).resolves.toEqual({
      status: "ready",
      slides: [slide("a"), slide("b")],
    });
  });

  it("turns a failure into an error state for that app only, and logs it", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const preview: ModulePreview = {
      getSlides: async () => {
        throw new Error("database down");
      },
    };
    await expect(loadSlides("reading", preview, context)).resolves.toEqual({ status: "error" });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("reading"), expect.any(Error));
  });
});
