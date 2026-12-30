import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithIntl } from "@/test/render-with-intl";

import { HomeGrid } from "./home-grid";
import { NoApps } from "./no-apps";
import { PreviewCard, PreviewMessage } from "./preview-card";

const card = (name: string, featured: boolean) => (
  <PreviewCard
    name={name}
    href={`/apps/${name.toLowerCase()}`}
    icon={null}
    openText="Abrir"
    openLabel={`Abrir ${name}`}
    featured={featured}
  >
    <PreviewMessage>Todavía no hay nada que mostrar aquí.</PreviewMessage>
  </PreviewCard>
);

describe("HomeGrid", () => {
  it("shows the featured app first and lists the others under their own heading", () => {
    renderWithIntl(
      <HomeGrid
        featured={card("Lecturas", true)}
        others={[
          { key: "expenses", card: card("Gastos", false) },
          { key: "investments", card: card("Inversiones", false) },
        ]}
        othersLabel="Otras apps"
      />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Lecturas" })).toBeDefined();
    const others = screen.getByRole("region", { name: "Otras apps" });
    const items = within(others).getAllByRole("listitem");
    expect(
      items.map((item) => within(item).getByRole("heading", { level: 3 }).textContent),
    ).toEqual(["Gastos", "Inversiones"]);
  });

  it("has no 'other apps' section when only one app is enabled", () => {
    renderWithIntl(
      <HomeGrid featured={card("Lecturas", true)} others={[]} othersLabel="Otras apps" />,
    );
    expect(screen.queryByRole("region", { name: "Otras apps" })).toBeNull();
  });
});

describe("PreviewCard", () => {
  it("links to the app with a name that includes the visible text", () => {
    renderWithIntl(card("Lecturas", true));
    const link = screen.getByRole("link", { name: "Abrir Lecturas" });
    expect(link.getAttribute("href")).toBe("/apps/lecturas");
    expect(link.textContent).toBe("Abrir");
  });

  it("announces a failed preview, but not an empty one", () => {
    renderWithIntl(
      <>
        <PreviewMessage>Todavía no hay nada que mostrar aquí.</PreviewMessage>
        <PreviewMessage tone="error">No se ha podido cargar esta vista previa.</PreviewMessage>
      </>,
    );
    expect(screen.getByRole("alert").textContent).toBe("No se ha podido cargar esta vista previa.");
  });
});

describe("NoApps", () => {
  it("leads to the apps section of Settings", () => {
    renderWithIntl(<NoApps />);
    expect(screen.getByRole("heading", { name: "No tienes ninguna app activada" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Elegir apps" }).getAttribute("href")).toBe(
      "/settings#apps",
    );
  });

  it("is translated", () => {
    renderWithIntl(<NoApps />, { locale: "en" });
    expect(screen.getByRole("link", { name: "Choose apps" })).toBeDefined();
  });
});
