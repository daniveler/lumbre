import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import es from "@/core/i18n/messages/es.json";

import reading from "../../i18n/es.json";
import { Markdown } from "./markdown";

function renderMarkdown(text: string) {
  return render(
    <NextIntlClientProvider locale="es" messages={{ ...es, reading }} timeZone="Europe/Madrid">
      <Markdown>{text}</Markdown>
    </NextIntlClientProvider>,
  );
}

describe("Markdown", () => {
  it("renders headings below the page's, lists and task lists", () => {
    renderMarkdown("# Personajes\n\n- Santiago Nasar\n- [x] Releer el final");
    expect(screen.getByRole("heading", { level: 3, name: "Personajes" })).toBeTruthy();
    expect(screen.getByText("Santiago Nasar")).toBeTruthy();
    expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(true);
  });

  it("never renders raw HTML", () => {
    const { container } = renderMarkdown(
      'Hola <img src="x" onerror="alert(1)"> <script>alert(1)</script>',
    );
    expect(container.querySelector("script, [onerror]")).toBeNull();
  });

  it("drops script links and opens the rest in a new tab", () => {
    renderMarkdown("[mal](javascript:alert(1)) y [bien](https://example.com)");
    expect(screen.getByText("mal").closest("a")?.getAttribute("href") ?? "").not.toMatch(
      /javascript/i,
    );
    expect(screen.getByRole("link", { name: "bien" }).getAttribute("rel")).toBe(
      "noopener noreferrer",
    );
  });

  it("loads images only from the app", () => {
    const { container } = renderMarkdown(
      "![mapa](/apps/reading/covers/u/b/mapa.png) ![espía](https://tracker.example/p.gif) ![otro](//evil.example/x.png)",
    );
    const images = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));
    expect(images).toEqual(["/apps/reading/covers/u/b/mapa.png"]);
    expect(screen.getByText("Imagen: espía")).toBeTruthy();
  });
});
