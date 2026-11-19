// Pega Constellation portal: navigation, Create menu and the home page. Navigation test ids (app-nav-<Rule>)
// exist since Infinity '26.1; older versions need text-based navigation (platform profile).
import { expect, type Page } from '@playwright/test';
import { type EnvironmentConfig, environmentUrl } from '../config/settings';

// The privacy dialog may or may not appear: dismissed whenever it blocks an action.
export async function handlePrivacyDialog(page: Page): Promise<void> {
  await page.addLocatorHandler(page.getByTestId(':privacy-dialog:accept'), async (accept) => {
    await accept.click();
  });
}

export async function openPortal(page: Page, environment: EnvironmentConfig): Promise<void> {
  await handlePrivacyDialog(page);
  await page.goto(environmentUrl(environment, 'portal'));
  await expect(page.getByTestId('app-nav-pyHome'), 'portal navigation did not appear').toBeVisible({ timeout: 60_000 });
}

// Identity check: the portal header's account button names the signed-in operator ("Account - <label>").
export async function expectSignedInAs(page: Page, label: string): Promise<void> {
  await expect(page.getByRole('button', { name: `Account - ${label}`, exact: true }), `signed in as another operator than "${label}"`).toBeVisible();
}

// The home page keeps rendering widgets after the navigation appears; a flyout opened before they settle
// closes again. The Tasks widget with its count is the last element observed to render.
export async function waitForHomeSettled(page: Page): Promise<void> {
  const tasks = page.getByTestId(':tasks:');
  await expect(tasks, 'home page widgets did not settle').toBeVisible();
  await expect(tasks.getByTestId(':list-toolbar:count')).toBeVisible();
}

// Create menu by keyboard: the flyout slides in under the pointer and is never stable for a click.
// The button keeps focus and marks the active item with aria-activedescendant (WAI-ARIA menu button).
export async function startCase(page: Page, caseType: string): Promise<void> {
  const create = page.getByRole('button', { name: 'Create', exact: true });
  const item = page.getByRole('menuitem', { name: caseType, exact: true });
  await create.press('Enter');
  await expect(item).toBeVisible();
  const itemId = await item.getAttribute('id');
  if (itemId === null || itemId.trim() === '') throw new Error(`Create menu item "${caseType}" has no id; keyboard selection cannot be verified`);
  await expect(create).toHaveAttribute('aria-activedescendant', itemId);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: `Create ${caseType}` }), `create dialog for ${caseType} did not open`).toBeVisible({ timeout: 30_000 });
}
