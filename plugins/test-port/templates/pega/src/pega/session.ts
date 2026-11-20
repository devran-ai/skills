// Pega login and sessions. Login in each test is the proven default. storageState per persona account is an
// option: it keeps cookies and localStorage but not sessionStorage (Playwright docs), and one stored state is one
// Pega requestor, so each parallel worker needs its own account. The login never records traces, screenshots or video.
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { assertConfigured, enterSecret, userName } from '../config/secrets';
import { type EnvironmentConfig, environmentUrl, projectRoot } from '../config/settings';

export class LoginRejectedError extends Error {
  override name = 'LoginRejectedError';
}

export const authDirectory = join(projectRoot, 'playwright', '.auth');

export function storageStatePath(persona: string, workerIndex: number): string {
  if (!/^[A-Za-z0-9]+$/.test(persona)) throw new Error(`Invalid persona name "${persona}"`);
  return join(authDirectory, `${persona}-${workerIndex}.json`);
}

// Pega classic login form ("User name", "Password", "Log in"). Hidden lock-screen fields carry similar labels,
// hence the visibility filter. Playwright dismisses the native alert shown on a rejected login.
export async function logIn(page: Page, environment: EnvironmentConfig, persona: string, workerIndex = 0): Promise<void> {
  assertConfigured(environment, persona, workerIndex);
  const user = page.getByLabel('User name', { exact: true }).filter({ visible: true });
  await blankPageOnFailure(page, async () => {
    await page.goto(environmentUrl(environment, 'login'));
    await expect(user, 'login page did not load').toBeVisible();
    await user.fill(userName(environment, persona, workerIndex));
    await enterSecret(page.getByLabel('Password', { exact: true }).filter({ visible: true }), environment, persona, workerIndex);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    try {
      await expect(user).toBeHidden();
    } catch {
      throw new LoginRejectedError(`Login rejected for persona "${persona}" (account ${workerIndex}) in environment "${environment.name}"`);
    }
  });
}

// On a failed step the page is emptied first: Playwright writes an ARIA snapshot of the open page into
// error-context.md, and that snapshot contains input values.
export async function blankPageOnFailure<T>(page: Pick<Page, 'goto'>, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    await page.goto('about:blank').catch(() => undefined);
    throw error;
  }
}

// A command-line override (--trace on, UI Mode) wins over a project's use settings, so the login refuses to run
// while recording is on.
export function recordingProblems(use: { trace?: unknown; screenshot?: unknown; video?: unknown }): string[] {
  const mode = (value: unknown) => (typeof value === 'object' && value !== null ? (value as { mode?: unknown }).mode : value) ?? 'off';
  return (['trace', 'screenshot', 'video'] as const).filter((n) => mode(use[n]) !== 'off').map((n) => `${n}: ${String(mode(use[n]))}`);
}

export function assertNotRecording(use: { trace?: unknown; screenshot?: unknown; video?: unknown }): void {
  const problems = recordingProblems(use);
  if (problems.length > 0) throw new Error(`The login must run without recording (${problems.join(', ')}); remove --trace/--video/--screenshot or leave UI Mode`);
}
