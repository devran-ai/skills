import { defineConfig } from '@playwright/test';
import { t2pProjects } from './t2p/projects';

declare const process: { env: Record<string, string | undefined> };

// Created by tosca-to-playwright for a new project. Tosca runs one TestCase after another,
// so tests start serial (1 worker) until their shared data and state are known to be independent.
export default defineConfig({
  testDir: './tests',
  // Tosca has no per-test time limit; end-to-end business flows often take minutes. Adjust per project.
  timeout: 5 * 60_000,
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: process.env.BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: t2pProjects,
});
