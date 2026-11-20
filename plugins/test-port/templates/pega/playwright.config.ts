// Projects are setup chains plus browser variants. Environments are config files chosen with TEST_ENV;
// case types are folders; ExecutionLists are tags.
import { defineConfig, devices } from '@playwright/test';
import { loadEnvironment, maxWorkers, readEnvVariable } from './src/config/settings';

const environment = loadEnvironment();
const ci = readEnvVariable('CI') !== undefined;
const storageState = environment.session === 'storage-state';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  // One account per worker and persona; never more workers than the smallest pool.
  workers: Math.min(maxWorkers(environment), Number(readEnvVariable('WORKERS') ?? 1)),
  retries: 0,
  failOnFlakyTests: true,
  forbidOnly: ci,
  timeout: 180_000,
  globalTimeout: ci ? 3 * 60 * 60 * 1000 : 0,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }], ['json', { outputFile: 'test-results/report.json' }]],
  use: {
    testIdAttribute: 'data-testid',
    locale: environment.browser.locale,
    timezoneId: environment.browser.timezoneId,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'gate', testMatch: 'setup/gate.setup.ts' },
    ...(storageState
      ? [
          { name: 'auth', testMatch: 'setup/auth.setup.ts', dependencies: ['gate'], teardown: 'auth-cleanup', use: { trace: 'off' as const, screenshot: 'off' as const, video: 'off' as const } },
          { name: 'auth-cleanup', testMatch: 'setup/auth.teardown.ts' },
        ]
      : []),
    { name: 'framework', testMatch: 'framework/**/*.spec.ts' },
    { name: 'chromium', testIgnore: ['setup/**', 'framework/**'], dependencies: [storageState ? 'auth' : 'gate'], use: { ...devices['Desktop Chrome'] } },
  ],
});
