import { expect, it } from "vitest";

import { LEGAL_CONTACT_EMAIL, PRIVACY_UPDATED_ON, TERMS_UPDATED_ON } from "./legal";

it("the legal pages name a real contact address", () => {
  expect(LEGAL_CONTACT_EMAIL).toMatch(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i);
  expect(LEGAL_CONTACT_EMAIL).not.toMatch(/example\.(com|org|net)$|pending/i);
});

it.each([PRIVACY_UPDATED_ON, TERMS_UPDATED_ON])("%s is a valid ISO date", (date) => {
  expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(Number.isNaN(new Date(date).getTime())).toBe(false);
});
