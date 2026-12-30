import type { ModuleContext, ModulePreview, PreviewSlide } from "@/core/modules/types";

export type SlidesResult =
  { status: "ready"; slides: PreviewSlide[] } | { status: "empty" } | { status: "error" };

/**
 * Asks one app for its home slides. A failure only affects that app's card (logged here, shown as an error state),
 * never the home page. Slides repeating a key are dropped, since the carousel keys them.
 */
export async function loadSlides(
  moduleId: string,
  preview: ModulePreview | undefined,
  context: ModuleContext,
): Promise<SlidesResult> {
  if (!preview) {
    return { status: "empty" };
  }
  try {
    const seen = new Set<string>();
    const slides = (await preview.getSlides(context)).filter((slide) => {
      if (seen.has(slide.key)) {
        return false;
      }
      seen.add(slide.key);
      return true;
    });
    return slides.length > 0 ? { status: "ready", slides } : { status: "empty" };
  } catch (cause) {
    console.error(`Could not load the home preview of "${moduleId}"`, cause);
    return { status: "error" };
  }
}
