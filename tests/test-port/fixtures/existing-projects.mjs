// Existing Playwright projects for the M7 checks (all fictional). Each is a map of files.
export const projects = {
  // A modern TypeScript project: own fixture, page objects with constructor locators, projects, CI, lint.
  modern: {
    "package.json": JSON.stringify({ name: "shop-e2e", private: true, type: "module", engines: { node: ">=22" }, scripts: { test: "playwright test" }, devDependencies: { "@playwright/test": "1.65.0", typescript: "6.0.3", "@types/node": "24.19.2" } }, null, 2),
    "playwright.config.ts": `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  retries: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:4999', trace: 'on-first-retry' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
`,
    "tsconfig.json": JSON.stringify({ compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler", strict: true, skipLibCheck: true, noEmit: true, types: ["node"] }, include: ["**/*.ts"] }, null, 2),
    "src/pages/home-page.ts": `import type { Page, Locator } from '@playwright/test';

export class HomePage {
  readonly heading: Locator;
  constructor(readonly page: Page) {
    this.heading = page.getByRole('heading');
  }
}
`,
    "src/fixtures.ts": `import { test as base } from '@playwright/test';
import { HomePage } from './pages/home-page';

export const test = base.extend<{ home: HomePage }>({
  home: async ({ page }, use) => { await use(new HomePage(page)); },
});
export { expect } from '@playwright/test';
`,
    "e2e/smoke.spec.ts": `import { test, expect } from '../src/fixtures';

test('a static page has a heading', async ({ page, home }) => {
  await page.setContent('<h1>Shop</h1>');
  await expect(home.heading).toHaveText('Shop');
});
`,
    ".github/workflows/ci.yml": "name: ci\non: [push]\njobs:\n  e2e:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n",
    ".gitignore": "node_modules/\ntest-results/\n",
  },
  // A legacy CommonJS project on the floor version: class-field locators with useDefineForClassFields, retries,
  // a custom test id attribute, Node 20, NodeNext resolution, no projects.
  legacy: {
    "package.json": JSON.stringify({ name: "legacy-e2e", private: true, engines: { node: "20.x" }, devDependencies: { "@playwright/test": "1.44.1", typescript: "5.4.5", "@types/node": "20.14.2" } }, null, 2),
    "playwright.config.ts": `import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  retries: 2,
  use: { testIdAttribute: 'data-qa' },
});
`,
    "tsconfig.json": JSON.stringify({ compilerOptions: { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", strict: true, skipLibCheck: true, noEmit: true }, include: ["tests/**/*.ts", "pages/**/*.ts"] }, null, 2),
    "pages/login-page.ts": `import type { Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}
  readonly user = this.page.getByLabel('User');
}
`,
    "tests/login.spec.ts": `import { test, expect } from '@playwright/test';

test('legacy page renders', async ({ page }) => {
  await page.setContent('<label>User<input></label>');
  await expect(page.getByLabel('User')).toBeVisible();
});
`,
  },
  // Below the floor: the user chooses the upgrade patch.
  old: {
    "package.json": JSON.stringify({ name: "old-e2e", private: true, devDependencies: { "@playwright/test": "1.40.0" } }, null, 2),
    "playwright.config.js": "const { defineConfig } = require('@playwright/test');\nmodule.exports = defineConfig({ testDir: './specs' });\n",
    "specs/a.spec.js": "const { test } = require('@playwright/test');\ntest('x', async () => {});\n",
  },
  // A monorepo: the Playwright package is packages/e2e.
  monorepo: {
    "package.json": JSON.stringify({ name: "mono", private: true, workspaces: ["packages/*"] }, null, 2),
    "packages/app/package.json": JSON.stringify({ name: "app", private: true }, null, 2),
    "packages/e2e/package.json": JSON.stringify({ name: "e2e", private: true, devDependencies: { "@playwright/test": "1.65.0" } }, null, 2),
    "packages/e2e/playwright.config.ts": "import { defineConfig } from '@playwright/test';\nexport default defineConfig({ testDir: './specs' });\n",
    "packages/e2e/specs/a.spec.ts": "import { test } from '@playwright/test';\ntest('x', async () => {});\n",
  },
  // Already BDD: playwright-bdd with features.
  bdd: {
    "package.json": JSON.stringify({ name: "bdd-e2e", private: true, type: "module", devDependencies: { "@playwright/test": "1.65.0", "playwright-bdd": "9.2.1" } }, null, 2),
    "playwright.config.ts": "import { defineConfig } from '@playwright/test';\nimport { defineBddConfig } from 'playwright-bdd';\nconst testDir = defineBddConfig({ features: 'features/**/*.feature', steps: 'steps/**/*.ts' });\nexport default defineConfig({ testDir });\n",
    "features/home.feature": "Feature: Home\n  Scenario: open\n    Given I open the home page\n",
    "steps/home.steps.ts": "import { createBdd } from 'playwright-bdd';\nconst { Given } = createBdd();\nGiven('I open the home page', async ({ page }) => { await page.setContent('<h1>x</h1>'); });\n",
  },
};
