"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FocusEvent, type ReactNode, useEffect, useReducer, useState } from "react";

import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/use-reduced-motion";

import { carouselReducer, initialCarouselState } from "../carousel";

export type CarouselSlide = { key: string; label: string; content: ReactNode };

const ENTER = { next: "slide-in-from-right-full", previous: "slide-in-from-left-full" } as const;
const LEAVE = { next: "slide-out-to-left-full", previous: "slide-out-to-right-full" } as const;

/**
 * An app's slides on the home page (docs/specs/home-previews.md, T-036). Rotates every `intervalS` seconds and
 * each change slides sideways. It stops while the pointer is over it or focus is inside it, and with the pause
 * button. With "reduce motion" nothing rotates by itself and changes are instant. Only the slide on screen is in
 * the accessibility tree; a slide the user picks is announced, an automatic one is not.
 */
export function PreviewCarousel({
  slides,
  intervalS,
}: {
  slides: CarouselSlide[];
  intervalS: number;
}) {
  const t = useTranslations("home.carousel");
  const reducedMotion = useReducedMotion();
  const [state, dispatch] = useReducer(carouselReducer, initialCarouselState);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);

  const count = slides.length;
  const index = Math.min(state.index, count - 1);
  const rotating = count > 1 && !reducedMotion && !stopped && !hovered && !focused;

  useEffect(() => {
    if (!rotating) {
      return;
    }
    // A new timer for every slide, so a slide the user picks also gets the full interval.
    const timer = setTimeout(() => dispatch({ type: "advance", count }), intervalS * 1000);
    return () => clearTimeout(timer);
  }, [rotating, count, intervalS, index]);

  const current = slides[index];
  if (!current) {
    return null;
  }
  const animate = !reducedMotion && state.previous !== null;
  const leaving = animate && state.previous !== null ? slides[state.previous] : undefined;

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocused(false);
    }
  };

  return (
    <div
      role="group"
      aria-roledescription={t("carousel")}
      className="flex flex-1 flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      <div
        className="relative flex flex-1 overflow-hidden"
        aria-live={state.byUser ? "polite" : "off"}
      >
        {leaving && (
          <div
            aria-hidden
            className={cn(
              "absolute inset-0 animate-out duration-500 ease-in-out fill-mode-forwards",
              LEAVE[state.direction],
            )}
            onAnimationEnd={() => dispatch({ type: "settled" })}
          >
            <SlideBody label={leaving.label}>{leaving.content}</SlideBody>
          </div>
        )}
        <div
          key={current.key}
          role="group"
          aria-roledescription={t("slide")}
          aria-label={t("slideLabel", { n: index + 1, total: count, label: current.label })}
          className={cn(
            "flex flex-1",
            animate && ["animate-in duration-500 ease-in-out", ENTER[state.direction]],
          )}
        >
          <SlideBody label={current.label}>{current.content}</SlideBody>
        </div>
      </div>
      {count > 1 && (
        <div className="flex items-center gap-1 px-2 pb-2">
          {slides.map((slide, n) => (
            <button
              key={slide.key}
              type="button"
              aria-label={t("goTo", { n: n + 1, label: slide.label })}
              aria-current={n === index ? "true" : undefined}
              onClick={() => dispatch({ type: "go", to: n, count })}
              className="group/dot flex size-8 items-center justify-center rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none",
                  n === index
                    ? "w-5 bg-primary"
                    : "w-1.5 bg-border group-hover/dot:bg-muted-foreground",
                )}
              />
            </button>
          ))}
          <span className="ml-auto text-xs text-muted-foreground tabular-nums" aria-hidden>
            {index + 1} / {count}
          </span>
          {!reducedMotion && (
            <button
              type="button"
              aria-label={stopped ? t("play") : t("pause")}
              onClick={() => setStopped(!stopped)}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&_svg]:size-3.5"
            >
              {stopped ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SlideBody({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-3 p-4 @md:p-6">
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
      <div className="flex-1">{children}</div>
    </div>
  );
}
