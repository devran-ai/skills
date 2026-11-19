// storageState mode only: one login per persona account per run, without any recording.
import { rmSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { assertConfigured } from '../../src/config/secrets';
import { loadEnvironment, maxWorkers } from '../../src/config/settings';
import { account } from '../../src/config/secrets';
import { expectSignedInAs, openPortal } from '../../src/pega/portal';
import { assertNotRecording, logIn, storageStatePath } from '../../src/pega/session';

const environment = loadEnvironment();

// One login per worker of this run (on a CI shard: the shard's own slice of each pool, see accountIndex).
for (const persona of Object.keys(environment.personas)) {
  Array.from({ length: maxWorkers(environment) }, (_w, index) => index).forEach((index) => {
    test(`log in ${persona} worker ${index}`, async ({ page }) => {
      assertNotRecording(test.info().project.use);
      assertConfigured(environment, persona, index);
      rmSync(storageStatePath(persona, index), { force: true });
      await logIn(page, environment, persona, index);
      await openPortal(page, environment);
      await expect(page, 'session fell back to the login page').not.toHaveURL(/!STANDARD$/);
      await expectSignedInAs(page, account(environment, persona, index).label);
      await page.context().storageState({ path: storageStatePath(persona, index) });
    });
  });
}
