import { cn } from "cn";
import Image from "next/image";

/**
 * A book cover at 2:3, or the title on a plain card when there is none. Decorative (`alt=""`): the title is
 * always written next to it. Unoptimised: stored covers need the user's session and provider covers are
 * already small, so the image optimiser would add nothing but cost.
 */
export function BookCover({
  src,
  title,
  sizes,
  className,
}: {
  src: string | null;
  title: string;
  /** Rendered width, for the browser to pick the request size (e.g. "180px"). */
  sizes: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-md bg-muted shadow-md",
        className,
      )}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} unoptimized className="object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full items-center justify-center p-2 text-center font-serif text-sm leading-snug [overflow-wrap:anywhere] hyphens-auto text-muted-foreground"
        >
          {title}
        </div>
      )}
    </div>
  );
}
