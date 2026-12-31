import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/test/render-with-intl";

import { type CarouselSlide, PreviewCarousel } from "./preview-carousel";

const slides: CarouselSlide[] = [
  { key: "now", label: "Leyendo ahora", content: "Dune" },
  { key: "last", label: "Último terminado", content: "Cien años de soledad" },
  { key: "next", label: "Siguiente en la lista", content: "El problema de los tres cuerpos" },
];

function prefersReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((media: string) => ({
      matches: reduce,
      media,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

const shown = () => screen.getByRole("group", { name: /^\d de \d: / }).getAttribute("aria-label");
const wait = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));
const carousel = () => screen.getByRole("group", { name: "" });

beforeEach(() => {
  vi.useFakeTimers();
  prefersReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("PreviewCarousel", () => {
  it("moves to the next slide every interval and back to the first after the last", () => {
    renderWithIntl(<PreviewCarousel slides={slides} intervalS={8} />);
    expect(shown()).toBe("1 de 3: Leyendo ahora");
    expect(screen.getByText("Dune")).toBeDefined();

    wait(7);
    expect(shown()).toBe("1 de 3: Leyendo ahora");
    wait(1);
    expect(shown()).toBe("2 de 3: Último terminado");
    wait(8);
    expect(shown()).toBe("3 de 3: Siguiente en la lista");
    wait(8);
    expect(shown()).toBe("1 de 3: Leyendo ahora");
  });

  it("stops while the pointer is over it", () => {
    renderWithIntl(<PreviewCarousel slides={slides} intervalS={5} />);
    fireEvent.mouseEnter(carousel());
    wait(20);
    expect(shown()).toBe("1 de 3: Leyendo ahora");

    fireEvent.mouseLeave(carousel());
    wait(5);
    expect(shown()).toBe("2 de 3: Último terminado");
  });

  it("stops while focus is inside, and goes on when it leaves", () => {
    renderWithIntl(
      <>
        <PreviewCarousel slides={slides} intervalS={5} />
        <button type="button">Fuera</button>
      </>,
    );
    act(() => screen.getByRole("button", { name: "Ir a la diapositiva 1: Leyendo ahora" }).focus());
    wait(20);
    expect(shown()).toBe("1 de 3: Leyendo ahora");

    act(() => screen.getByRole("button", { name: "Fuera" }).focus());
    wait(5);
    expect(shown()).toBe("2 de 3: Último terminado");
  });

  it("goes to the slide of a dot, marks it and announces it, unlike automatic changes", () => {
    const { container } = renderWithIntl(<PreviewCarousel slides={slides} intervalS={5} />);
    const live = () => container.querySelector("[aria-live]")?.getAttribute("aria-live");
    expect(live()).toBe("off");

    const third = screen.getByRole("button", {
      name: "Ir a la diapositiva 3: Siguiente en la lista",
    });
    fireEvent.click(third);
    expect(shown()).toBe("3 de 3: Siguiente en la lista");
    expect(third.getAttribute("aria-current")).toBe("true");
    expect(live()).toBe("polite");

    // Leaving the carousel resumes it; automatic changes are not announced.
    fireEvent.mouseLeave(carousel());
    act(() => third.blur());
    wait(5);
    expect(shown()).toBe("1 de 3: Leyendo ahora");
    expect(live()).toBe("off");
  });

  it("can be paused and resumed with its button", () => {
    renderWithIntl(<PreviewCarousel slides={slides} intervalS={5} />);
    fireEvent.click(screen.getByRole("button", { name: "Pausar las diapositivas" }));
    fireEvent.blur(screen.getByRole("button", { name: "Reanudar las diapositivas" }));
    wait(30);
    expect(shown()).toBe("1 de 3: Leyendo ahora");

    fireEvent.click(screen.getByRole("button", { name: "Reanudar las diapositivas" }));
    fireEvent.blur(screen.getByRole("button", { name: "Pausar las diapositivas" }));
    wait(5);
    expect(shown()).toBe("2 de 3: Último terminado");
  });

  it("slides the new slide in from the side it comes from", () => {
    renderWithIntl(<PreviewCarousel slides={slides} intervalS={5} />);
    wait(5);
    const entering = screen.getByRole("group", { name: "2 de 3: Último terminado" });
    expect(entering.className).toContain("slide-in-from-right-full");

    fireEvent.click(screen.getByRole("button", { name: "Ir a la diapositiva 1: Leyendo ahora" }));
    expect(screen.getByRole("group", { name: "1 de 3: Leyendo ahora" }).className).toContain(
      "slide-in-from-left-full",
    );
  });

  it("with a single slide, shows it without controls and never moves", () => {
    renderWithIntl(<PreviewCarousel slides={slides.slice(0, 1)} intervalS={3} />);
    wait(30);
    expect(shown()).toBe("1 de 1: Leyendo ahora");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("with reduced motion, does not rotate or animate, but the dots still work", () => {
    prefersReducedMotion(true);
    renderWithIntl(<PreviewCarousel slides={slides} intervalS={3} />);
    wait(30);
    expect(shown()).toBe("1 de 3: Leyendo ahora");
    expect(screen.queryByRole("button", { name: "Pausar las diapositivas" })).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Ir a la diapositiva 2: Último terminado" }),
    );
    const current = screen.getByRole("group", { name: "2 de 3: Último terminado" });
    expect(current.className).not.toContain("animate-in");
  });

  it("is translated", () => {
    renderWithIntl(<PreviewCarousel slides={slides} intervalS={5} />, { locale: "en" });
    expect(screen.getByRole("group", { name: "1 of 3: Leyendo ahora" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Pause the slides" })).toBeDefined();
  });
});
