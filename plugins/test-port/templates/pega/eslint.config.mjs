// Lint guards. Inline disable comments are ignored: an exception is a reviewed change of this file.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import playwright from 'eslint-plugin-playwright';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const noEnvironmentAccess = { selector: "MemberExpression[object.name='process'][property.name='env']", message: 'Read configuration and secrets only through src/config.' };
const noStatusChange = { selector: "CallExpression[callee.type='MemberExpression'][callee.property.name=/^(skip|fixme|fail|only)$/]", message: 'skip, fixme, fail and only need a reviewed exception here, with an issue id.' };

// Flows that assert (migrated Tosca blocks with checks) count as assertions for expect-expect, and so does signIn,
// which waits for the portal. Read from the code, so the list never goes stale.
const flowsDir = new URL('./src/flows/', import.meta.url);
const assertingFlows = existsSync(flowsDir)
  ? readdirSync(flowsDir, { recursive: true }).map(String).filter((f) => f.endsWith('.ts')).flatMap((f) => [...readFileSync(new URL(f, flowsDir), 'utf8').matchAll(/export async function (\w+)[\s\S]*?\n\}/g)].filter((m) => /\bexpect(\.poll)?\(/.test(m[0])).map((m) => m[1]))
  : [];

export default defineConfig(
  { ignores: ['node_modules/', 'test-results/', 'playwright-report/', 'playwright/', 'migration/', 'scripts/', '.features-gen/'] },
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommended],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-syntax': ['error', noEnvironmentAccess],
    },
  },
  {
    files: ['tests/**/*.ts', 'src/**/*.ts', 'steps/**/*.ts'],
    plugins: { playwright },
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-skipped-test': ['error', { disallowFixme: true }],
      'playwright/no-focused-test': 'error',
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-nth-methods': 'error',
      'playwright/expect-expect': ['warn', { assertFunctionNames: [...assertingFlows, 'signIn'] }],
      'no-restricted-syntax': ['error', noEnvironmentAccess, noStatusChange],
    },
  },
  // Specs and Gherkin step definitions call components and flows only: no raw selectors.
  { files: ['tests/**/*.spec.ts', 'steps/**/*.ts'], rules: { 'playwright/no-raw-locators': 'error' } },
  // Blueprint B: a Then step definition holds its check (playwright-bdd runs it inside the generated test).
  { files: ['steps/**/*.ts'], rules: { 'playwright/no-standalone-expect': 'off' } },
  { files: ['src/config/**/*.ts'], rules: { 'no-restricted-syntax': ['error', noStatusChange] } },
  // Tables address rows and cells by position on purpose (Tosca # steering, header index).
  { files: ['src/pega/tables.ts'], rules: { 'playwright/no-nth-methods': 'off' } },
  // Setup projects assert through their helpers (gate, login) and clean up without assertions.
  { files: ['tests/setup/**/*.ts'], rules: { 'playwright/expect-expect': 'off' } },
  // Framework self-tests build static pages with page.setContent.
  { files: ['tests/framework/**/*.ts'], rules: { 'playwright/no-raw-locators': 'off' } },
);
