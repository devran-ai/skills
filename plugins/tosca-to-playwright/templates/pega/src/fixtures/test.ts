// The only `test` and `expect` the specs import. `as(persona)` opens one browser context per persona inside the
// same test, so one case can move between operators (four-eyes, approvals, routing). Worker i uses account i of
// each persona's pool; a pool smaller than the worker count fails with a clear message before any login.
import { type BrowserContext, type Page, test as base } from '@playwright/test';
import { type EnvironmentConfig, loadEnvironment } from '../config/settings';
import { CaseView } from '../pega/case-view';
import { Fields } from '../pega/fields';
import { account } from '../config/secrets';
import { expectSignedInAs, openPortal } from '../pega/portal';
import { logIn, storageStatePath } from '../pega/session';

export type AsPersona = (persona: string) => Promise<Page>;

export const test = base.extend<{ environment: EnvironmentConfig; as: AsPersona }>({
  environment: async ({}, use) => {
    await use(loadEnvironment());
  },
  as: async ({ browser, environment }, use, testInfo) => {
    const contexts: BrowserContext[] = [];
    const worker = testInfo.parallelIndex;
    await use(async (persona) => {
      const options = { locale: environment.browser.locale, timezoneId: environment.browser.timezoneId };
      const context =
        environment.session === 'storage-state'
          ? await browser.newContext({ ...options, storageState: storageStatePath(persona, worker) })
          : await browser.newContext(options);
      contexts.push(context);
      const page = await context.newPage();
      if (environment.session === 'login-per-test') await logIn(page, environment, persona, worker);
      await openPortal(page, environment);
      await expectSignedInAs(page, account(environment, persona, worker).label);
      return page;
    });
    for (const context of contexts) await context.close();
  },
});

export { expect } from '@playwright/test';
export { CaseView, Fields };
