# Blueprint A: Layered Playwright for {{workspace}}

**What it is.** Tests are TypeScript specs on the Playwright Test runner. They call screen classes (`src/screens/`, one per Tosca Module), business flows (`src/flows/`, from reused Tosca blocks) and the Pega layer (`src/pega/`: fields, case view, portal, tables, sign-in). This is the official Playwright pattern: page and component objects, fixtures, web-first assertions. Every Tosca check becomes an `expect` in the spec.

**Choose it when:** a test or development team owns the suite, and the readers of the tests can read TypeScript.
**Not when:** business analysts must read or write the scenarios. Then see Blueprint B, which is built on A.

## Layers (ISTQB gTAA)

| Layer | Holds | In this workspace |
|---|---|---|
| Test definition | specs, data modules | {{specCount}} spec files, {{templateCount}} data module(s) |
| Test adaptation | `src/pega/` Pega layer, `src/screens/`, `src/flows/` | case type(s): {{caseTypes}} |
| Test execution | Playwright projects: {{projects}} | |
| Test management | tags (ExecutionLists), annotations (`tosca-id`, `tosca-path`), JUnit; Requirement tags and a traceability export are planned (0.4.0) | |

## Folder tree
```
{{folders}}
src/fixtures/test.ts   the only test/expect; as(persona)
config/environments/   one file per environment (TEST_ENV), from the TCP configurations
tests/setup/           gate (and auth, with storageState)
tests/contract/        rendering contract, first after every Pega upgrade
```

## Sample: the code generation will write for your TestCase "{{sampleTest}}"
Taken from a generation run in memory during the analysis. Screens hold the locators, the Pega layer signs in and checks the operator, each Tosca step is a comment above its code, and every Tosca check is an `expect` in the spec.
```ts
{{sampleCode}}
```

## Configuration, data, auth, traceability
- **Environments:** `config/environments/<name>.json` (origin, paths, personas), prefilled with the persona keys the tests sign in as. Tosca TCP values the tests use stay in `src/support/configurations.ts`. Secrets are kept only in environment variables: `.env` locally, the CI secret store in pipelines.
- **Data:** TemplateInstance rows with the same structure become one typed `readonly` data module and one data-driven test; rows with a different structure stay separate tests. Tosca TDS references are not converted yet: they are generated as failing tests with their reason and converted by hand in the completion loop (data contracts and DX API factories are planned).
- **Auth:** `signIn(persona)` logs the test's page in (or restores storageState) and checks the signed-in operator; `as(persona)` adds another persona in its own context. One account per parallel worker.
- **Traceability:** ExecutionLists become tags; the `tosca-id` and `tosca-path` annotations feed the Tosca comparison. Requirement tags (`@req-<id>`) are added by hand today; their generation is planned.

## CI and quality
- **Pipelines:** generated when you choose a CI provider (GitHub Actions, proven on a fixture; Azure DevOps, validated against the published schema): checks with the secret scan's self-test, the contract, tests (pull request: the changed tests 3 times; nightly and manual: everything, sharded; after a deployment: one project), merged JUnit and HTML report, and a secret scan of every artifact. `docs/ci.md` describes them and the parity window.
- **Lint:** no raw selectors in specs, no skip/only, no `process.env` outside `src/config`, no fixed waits.
- **Gates:** retries 0, every Tosca check counted, mutation of checks, `--repeat-each=3` for new tests, secret scan of every artifact.

## Tosca constructs
| Tosca | Becomes |
|---|---|
| Module / ModuleAttribute (data-testid) | `Fields` call by label |
| Reusable TestStepBlock | flow function, or a Pega layer call for platform blocks |
| Login, gate, overlay and reset blocks | `as(persona)`, gate project, `addLocatorHandler`, fresh context |
| TemplateInstance rows | data module plus a data-driven spec |
| Verify / WaitOn | `expect` in the spec |
| Constraint / `$` / `#` | not converted yet: a failing test with its reason; written by hand with the `Table` helper of the Pega layer |
| ExecutionList / TCP configuration | tag / environment file |

## Trade-offs
- **Strengths:** lowest maintenance; full Playwright tooling (trace, UI Mode, codegen); no extra runtime.
- **Costs:** readers need TypeScript; business-readable documentation comes from the test titles, not from Gherkin.
- **Team skills:** TypeScript basics, Playwright locators and fixtures. The platform layer hides Pega specifics.

## References
- https://playwright.dev/docs/pom
- https://playwright.dev/docs/test-fixtures
- https://playwright.dev/docs/best-practices
- https://playwright.dev/docs/test-parameterize
