import type { Page } from "@playwright/test";

/**
 * A form field by its label, visible only. Next.js keeps recently visited pages in the DOM (hidden) for
 * back/forward navigation, so the sign-in form can still be there while another form is on screen.
 * `getByRole` already skips hidden elements, but password inputs have no role.
 */
export function field(page: Page, label: string, options?: { exact?: boolean }) {
  return page.getByLabel(label, options).filter({ visible: true });
}
