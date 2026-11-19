// Waiting on Pega, only as web-first conditions (no fixed waits). Since Playwright 1.65 actions wait until an
// element is no longer inert, so a modal dialog that makes the page behind it inert holds clicks on that page
// until it closes. These helpers make the dialog state explicit, so a failure names the dialog, not a timeout.
import { expect, type Locator, type Page } from '@playwright/test';

export async function dialog(page: Page, name: string | RegExp, timeout = 30_000): Promise<Locator> {
  const d = page.getByRole('dialog', { name });
  await expect(d, `dialog "${String(name)}" did not open`).toBeVisible({ timeout });
  return d;
}

export async function dialogClosed(page: Page, name: string | RegExp, timeout = 30_000): Promise<void> {
  await expect(page.getByRole('dialog', { name }), `dialog "${String(name)}" did not close`).toBeHidden({ timeout });
}

// Ready marker for a screen: wait for the element the next step needs, with a message that names the screen.
export async function ready(marker: Locator, screen: string, timeout = 30_000): Promise<void> {
  await expect(marker, `${screen} did not become ready`).toBeVisible({ timeout });
}
