import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { renderWithIntl } from "@/test/render-with-intl";

import Home from "./page";

// The account status reads the session on the server; it has its own E2E coverage (e2e/auth.spec.ts).
vi.mock("@/core/auth/ui/account-status", () => ({ AccountStatus: () => null }));

test("renders the app name and the Spanish tagline by default", () => {
  renderWithIntl(<Home />);
  expect(screen.getByRole("heading", { level: 1, name: "Lumbre" })).toBeDefined();
  expect(screen.getByText("Tu centro de mando personal.")).toBeDefined();
});

test("renders the English tagline for the en locale", () => {
  renderWithIntl(<Home />, { locale: "en" });
  expect(screen.getByText("Your personal command centre.")).toBeDefined();
});
