import { expect, it } from "vitest";

import { PRIVACY_CONTACT_EMAIL, PRIVACY_UPDATED_ON } from "./privacy";

it("the privacy policy names a real contact address", () => {
  expect(PRIVACY_CONTACT_EMAIL).toMatch(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i);
  expect(PRIVACY_CONTACT_EMAIL).not.toMatch(/example\.(com|org|net)$|pending/i);
});

it("the policy date is a valid ISO date", () => {
  expect(PRIVACY_UPDATED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(Number.isNaN(new Date(PRIVACY_UPDATED_ON).getTime())).toBe(false);
});
