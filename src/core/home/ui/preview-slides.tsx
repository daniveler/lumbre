import type { PreviewSlide } from "@/core/modules/types";

/**
 * An app's slides. For now only the first one is shown; the carousel (rotation, dots, sideways animation) comes
 * with T-036.
 */
export function PreviewSlides({ slides }: { slides: PreviewSlide[] }) {
  const [slide] = slides;
  if (!slide) {
    return null;
  }
  return (
    <div className="flex flex-1 flex-col gap-3 p-4 @md:p-6">
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {slide.label}
      </p>
      <div className="flex-1">{slide.content}</div>
    </div>
  );
}
