# Target project

## Layout of a new project (Blueprint A, layered)
| Path | Contents |
|---|---|
| `src/pega/` | Pega layer (Pega applications): fields by label-derived test id, case view, portal, tables, waits, session, environment gate, contract |
| `src/screens/<screen>.ts` | One class per Tosca Module; locators set in the constructor, Pega fields by test id |
| `src/flows/<flow>.ts` | Reusable Tosca TestStepBlocks with their business parameters |
| `src/data/<area>-<id>-<rows>.ts` | Data rows of data-driven tests, fields named after the Tosca values |
| `src/support/` | Tosca expression runtime (`tosca.ts`), configurations from the TCPs, `projects.ts` |
| `src/config/` | The only code that reads configuration and secrets |
| `src/fixtures/test.ts` | The only `test` and `expect`; `signIn(persona)`, `as(persona)` |
| `tests/<case type>/<area>.spec.ts` | One test per TestCase or data row; annotations `tosca-id`, `tosca-path`; tags `@cfg-<configuration>`, `@ws-<workstate>` |
| `tests/setup/`, `tests/contract/`, `tests/framework/` | Gate (and sign-in per persona with storageState), rendering contract, the layer's self-tests |
| `config/environments/<env>.json`, `config/contract.json` | Environments chosen with `TEST_ENV`; contract states |
| `docs/` | `runbooks.md`; `ci.md` when a CI provider was chosen |
| `migration/` | `model.json`, `ledger.json`, `verify.json`, `report.md`, `equivalence.md`, `build-evidence.md`, `changes.md` |
| `playwright.config.ts` | Workers capped by the smallest persona pool (1 by default), `retries: 0`, trace, screenshot and video on failure; list, html, junit and json reporters; gate, one project per Tosca configuration, framework and contract |

**Blueprint B** adds `features/<case type>/<area>.feature`, `steps/<case type>/{given,when,then}.steps.ts`, business flows in `src/flows/<case type>/`, `src/fixtures/bdd.ts` and `src/support/{bdd,tosca-ids}.ts`. `bddgen` writes `.features-gen/` before every run (git-ignored).

**Flat layout (0.2.1 only):** `tests/<Tosca folder>/…`, `pages/`, `blocks/`, `t2p/`. It is written only without `--plan` and without `--layout`; `generate --layout layered|bdd` upgrades it in place.

## Existing project
Run `t2p detect-target` first. The migration then follows the project:
- code in `src/tosca/` (or `tosca/` without a `src/` folder) and tests in `<testDir>/tosca/`;
- the generated fixture extends the project's own `test`;
- Tosca configuration projects carry a `tosca-` prefix, with their own testDir, no retries and a worker cap;
- environment files and the contract in `<code folder>/config/`.

The project's config, `package.json` (scripts `tosca:check`, `tosca:test`, `tosca:contract`, `tosca:scan-secrets`) and `.gitignore` change only through patches in `migration/patches/`, applied on yes (`t2p apply-patches`). Playwright and TypeScript are not upgraded as a side effect; below @playwright/test 1.44 the user decides on the upgrade first.

## Locators
- **Order used by the generator:**
  1. test id;
  2. `#id`;
  3. CSS;
  4. XPath;
  5. label;
  6. placeholder;
  7. role + name (buttons, links);
  8. `name` attribute;
  9. exact text.
- **The Tosca Module name is never used as a locator.**
- **With access to the application,** open each page once and check that every locator in `src/screens/` resolves to exactly one element. Prefer `getByRole` or `getByTestId` where the DOM supports it, and keep the Tosca name in the comment. For Pega fields the rendering contract checks uniqueness.
- **Frames, popups, downloads and dialogs:** use `frameLocator`, `context.waitForEvent('page')`, `page.waitForEvent('download')`, and `page.on('dialog')`. The generator flags them for review when the Tosca identification shows them.

## Authentication and data
- **Login:** `signIn(persona)` logs in per test (default) or restores a persona's `storageState` when the plan chose it. Tests that check the login itself keep the Tosca login.
- **Secrets:** environment variables named in `.env.example` (persona accounts, `T2P_SECRET_<NAME>`, `T2P_SECRET_STEP_<NAME>`) from `.env`, a shared lab file or the CI secret store. Never in code, test titles or traces; `npm run scan-secrets` checks the artifacts.
- **Test data:** each test creates or selects its own data. Do not share state across tests unless Tosca did, and then keep them serial.

## Running and CI
- **Check, discover and run:** `npm run check` (types, lint, framework self-tests), `TEST_ENV=<env> npm run contract`, then `TEST_ENV=<env> npm test`. In PowerShell set `$env:TEST_ENV='<env>'` first.
- **Artefacts:** traces, screenshots and video on failure under `test-results/`, the HTML report in `playwright-report/`, JUnit in `test-results/junit.xml`.
- **CI:** the generated pipeline and `docs/ci.md` (stages, variables, runner, shards).
