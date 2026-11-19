# Runbooks

How the team runs, extends and fixes this suite. Each runbook ends with the checks that must stay green: `npm run check` (types, lint, framework self-tests) and the tests it touches, run twice.

## 1. Run the suite
The commands below are for macOS and Linux shells. In PowerShell, set the environment first (`$env:TEST_ENV='<env>'`) and leave out `TEST_ENV=<env>` in front of the command.

1. The first time `npm install` (commit `package-lock.json`); afterwards `npm ci`. Then `npx playwright install chromium`.
2. Set the variables of `.env.example` in `.env` (or `DOTENV_PATH` to a shared lab file).
3. `TEST_ENV=<env> npm run check`.
4. `TEST_ENV=<env> npm run contract` after a Pega change, then `TEST_ENV=<env> npm test`.
5. `npm run scan-secrets` after every run that produced artifacts.

## 2. Add a test
1. Put it in the spec of its business area (`tests/<case type>/<area>.spec.ts`), or the feature (`features/…`) for BDD.
2. Use the existing screens and flows. A new check is one `expect` in the spec, or one Then step.
3. Tag it with its Playwright project (`@cfg-<configuration>`), and add the requirement annotation when there is one.
4. Run it twice (`--repeat-each=2`). Then break its last check on purpose once: the test must fail.

## 3. Add a field or a component
1. Pega field: one line in its screen class, by label (`fields.text('Loan amount')`). The test id is derived from the label.
2. Not a Pega field: a locator by role or test id in the screen constructor, never a CSS chain.
3. Add the field's test id to `config/contract.json` when it must be unique on its page state.

## 4. Add a persona or a case type
1. Persona: add its accounts to `config/environments/<env>.json` (`userVariable`, `passwordVariable`, `label` as shown in the portal). Set the variables in `.env` or the CI secret store.
2. One account per worker and per CI shard: the smallest pool caps the workers.
3. Case type: a folder under `tests/` (or `features/`), its screens and flows, and the contract states of its main pages.

## 5. After a Pega upgrade
1. Run `npm run contract` first. A failure names the test id that changed or is no longer unique.
2. Fix the screen classes or the Pega layer (`src/pega/`), never the expected values.
3. Run the full suite twice. Record the Pega version in the layer header of `src/pega/`.

## 6. After a Playwright upgrade
1. Read the release notes for the versions skipped.
2. Update `@playwright/test` (exact pin) and the CI image tag together; `npm run check` fails when they differ.
3. Run the suite on a branch; merge only when it is green.

## 7. Triage a red run
1. **Environment:** the gate failed, or many tests fail at sign-in. Then the environment is down or changed; ask its owner. This is not a test defect.
2. **Blocked:** a missing variable or account. The report names what to set.
3. **Test:** a locator no longer matches (the trace shows the page). Fix the screen class.
4. **Product:** the application behaves differently from the requirement. The test stays red, and the defect is reported with the trace.

Never add retries, weaken a check or skip a test to make a run green.

## 8. A known product defect
1. Keep the test red, and link the defect in its annotation (`defect`).
2. Use `test.fail()` only as a reviewed exception in `eslint.config.mjs`, with the defect id, and remove it when the fix ships.

## 9. Rotate secrets
1. Change the password in Pega, then in the CI secret store and the shared lab `.env`.
2. Run one test per persona and `npm run scan-secrets`.
3. Never put a password in a file in git, a ticket or a chat.

## AI-assisted changes
Playwright's test agents and MCP may propose locators or test drafts. They never change expected values or skip tests. Every change goes through a reviewed pull request.
