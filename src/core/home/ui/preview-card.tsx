import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * One app on the home page: header (icon, name, link to the app) and its slides. The body is a CSS container, so
 * a module's slides adapt to the featured and compact cards with container queries (`@md:` …).
 */
export function PreviewCard({
  name,
  href,
  icon,
  openText,
  openLabel,
  featured,
  children,
}: {
  name: string;
  href: string;
  icon: ReactNode;
  /** Visible text of the link ("Abrir") and its accessible name, which contains it ("Abrir Lecturas"). */
  openText: string;
  openLabel: string;
  featured: boolean;
  children: ReactNode;
}) {
  const Heading = featured ? "h2" : "h3";
  return (
    <Card className="flex-1 gap-0 py-0">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary [&_svg]:size-4">
          {icon}
        </span>
        <Heading className={cn("font-semibold", featured ? "text-base" : "text-sm")}>
          {name}
        </Heading>
        <Link
          href={href}
          aria-label={openLabel}
          className="-my-2 ml-auto flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {openText}
          <ArrowRightIcon aria-hidden className="size-4" />
        </Link>
      </div>
      <div className="@container flex flex-1 flex-col">{children}</div>
    </Card>
  );
}

/** A note in place of the slides: nothing to show yet, or the preview failed. */
export function PreviewMessage({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "error";
}) {
  return (
    <p
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "m-auto max-w-xs p-6 text-center text-sm",
        tone === "error" ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {children}
    </p>
  );
}

/** Placeholder while an app prepares its slides. */
export function PreviewSlidesSkeleton() {
  return (
    <div aria-hidden className="flex flex-1 flex-col gap-3 p-4">
      <Skeleton className="h-3 w-24" />
      <div className="flex gap-4">
        <Skeleton className="aspect-[2/3] w-16 shrink-0" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    </div>
  );
}

/** Placeholder for the whole home grid while the user's apps load. */
export function HomeGridSkeleton() {
  return (
    <div aria-hidden className="grid gap-5 lg:grid-cols-3">
      <Skeleton className="min-h-80 rounded-xl lg:col-span-2 lg:row-span-2" />
      <Skeleton className="hidden min-h-64 rounded-xl lg:block" />
      <Skeleton className="hidden min-h-64 rounded-xl lg:block" />
    </div>
  );
}
