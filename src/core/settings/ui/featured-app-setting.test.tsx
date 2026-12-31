import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/test/render-with-intl";

import { FeaturedAppSetting } from "./featured-app-setting";

const apps = [
  { id: "reading", name: "Lecturas" },
  { id: "expenses", name: "Gastos" },
];
const onByDefault = { featureLastOpened: true, featuredModuleId: null };

describe("FeaturedAppSetting", () => {
  it("features the last app opened by default, with the select only as a fallback", () => {
    renderWithIntl(<FeaturedAppSetting saved={onByDefault} apps={apps} save={vi.fn()} />);
    const toggle = screen.getByRole("switch", { name: "Destacar la última app que has abierto" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    const select = screen.getByRole("combobox", { name: "App destacada" }) as HTMLSelectElement;
    expect(select.disabled).toBe(true);
    // Nothing chosen yet: it shows the app the home falls back to.
    expect(select.value).toBe("reading");
  });

  it("turning the switch off saves the app shown and lets the user pick another", async () => {
    const save = vi.fn().mockResolvedValue({ ok: true });
    renderWithIntl(<FeaturedAppSetting saved={onByDefault} apps={apps} save={save} />);

    await act(async () => fireEvent.click(screen.getByRole("switch")));
    expect(save).toHaveBeenLastCalledWith({
      featureLastOpened: false,
      featuredModuleId: "reading",
    });
    expect(screen.getByText("Esta app se mostrará siempre en grande en el inicio.")).toBeDefined();

    const select = screen.getByRole("combobox", { name: "App destacada" }) as HTMLSelectElement;
    expect(select.disabled).toBe(false);
    await act(async () => fireEvent.change(select, { target: { value: "expenses" } }));
    expect(save).toHaveBeenLastCalledWith({
      featureLastOpened: false,
      featuredModuleId: "expenses",
    });
  });

  it("puts the choice back and says so when saving fails", async () => {
    const save = vi.fn().mockResolvedValue({ ok: false, error: "unexpected" });
    renderWithIntl(<FeaturedAppSetting saved={onByDefault} apps={apps} save={save} />);

    await act(async () => fireEvent.click(screen.getByRole("switch")));
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("explains what to do when no app is enabled", () => {
    renderWithIntl(<FeaturedAppSetting saved={onByDefault} apps={[]} save={vi.fn()} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(
      screen.getByText("Activa alguna app en la sección Apps para elegir cuál destacar."),
    ).toBeDefined();
  });
});
