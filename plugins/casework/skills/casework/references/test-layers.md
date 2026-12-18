# Test layers for Pega applications

Pick the layer by what is being verified, not by the tool name. Pega separates unit, API and UI testing in its test automation guidance (official, [Test automation](https://academy.pega.com/topic/test-automation/v6)).

## Choosing a layer
| Verify | Layer | Typical tool |
|---|---|---|
| Rule logic: decision tables, when rules, data transforms, activities and other supported rule types | PegaUnit | Pega authoring plugin (`run-pegaunits`), Infinity Studio on '26 and later, Dev Studio before (see `sources.md`), Deployment Manager |
| Case lifecycle on Constellation: stages, assignments, API and UI behaviour | Application Tests | Pega (AI authoring; Playwright/TypeScript packages) |
| Case behaviour through the API, independent of the UI | DX API tests | Pega plugin case tools, Playwright `APIRequestContext`, any HTTP client |
| Real screens, cross-application journeys, browsers | External UI tests | Playwright, Tosca, Selenium |
| Release readiness | Pipeline gates | Deployment Manager |

An API pass is not a UI pass, and a UI pass is not a rule-coverage proof: report each layer separately.

## PegaUnit
- Tests supported rule types with setup, assertions and cleanup; runs from the UI, test APIs and pipelines (official, [PegaUnit](https://academy.pega.com/topic/unit-testing-using-pega-software/v1/in/41041/32511)).
- The plugin runs a branch's tests with `run-pegaunits` (vendor, tool description) and has the Pega runtime guides `methodology-generate-tests` and `rules-rule-test-unit-case`, plus `methodology-application-tests` on `25-1` and `26-1` (observed): load them with `get-skill` before writing a test rule.
- The guide lists the rule types it can author tests for: Activity, Data Transform, When, Decision Table, Decision Tree, Declare Expressions, Data Page, Report Definition. The product may support more.
- Supported rule types change by version: check the version's list, never assume.
- Runs outside one branch (test suites, base rulesets): workflows.md Q4. Pega also documents a PegaUnit REST route, `POST /prweb/api/v1/pegaunits/execute` with access group, application, test suite, branch and coverage parameters, and a results call (official, [Academy](https://academy.pega.com/topic/integration-pega-unit-tests-cicd/v1); authentication method and release not stated: unverified). Prefer `run-pegaunits`; use REST with access the user provides.

## Application Tests (Constellation)
Plugin guides and authoring for these tests exist on guide folders `25-1` and `26-1` only; on `24-2`, stop after coverage planning (observed). Facts from a Pega product-team Q&A dated 2026-09-30 (vendor, [Q&A recap](https://community.pega.com/blog/qa-recap-accelerate-devops-blueprint-onboarding-ai-driven-test-authoring-automation)); check the tenant before relying on them:
- New term for testing Constellation apps: UI and API (DX API) tests. Generated with AI as Playwright/TypeScript; AI can update tests from branch changes; external AI tools can author through Pega MCP (needs the GenAI bundle).
- Constellation only (hybrid apps if the top-level app is Constellation); not UI Kit, Theme-Cosmos, custom components, landing pages, external-only REST, integration simulation or load.
- Managed execution only on Pega Cloud 3 via Deployment Manager; elsewhere download the package and run it in your own CI. No native external trigger API as of 2026-09 (roadmap); no automatic cleanup of test data; 100 % pass required in the pipeline at that date, though privileged users can skip failed tasks by hand.
- Scenario Testing is being deprecated because it does not support Constellation.

## Scenario tests (legacy)
UI-based tests for UI Kit applications; run in Deployment Manager with a Selenium provider or through `POST /prweb/api/v1/scenariotests/execute` (official, Deployment Manager 8.5 task catalog, now in Pega's documentation archive; confirm for your version). Do not propose them for new Constellation work.

## DX API tests and test data
- DX API v2 at `/prweb/api/application/v2`: cases, assignments, actions, views, attachments; OAuth 2.0 client registration (official, [DX API](https://academy.pega.com/topic/pega-digital-experience-api/v3); check the latest version of that page; the path is also `observed` in the server).
- The plugin's `create-case`, `get-assignment` and `perform-action` drive the same API (observed); load `methodology-dx-api-assignment-action` for non-trivial payloads.
- Constellation and Traditional (UI Kit) DX APIs differ in payloads and capabilities; do not mix them.
- Test data: create what the run needs, tag it so it can be found, and clean up only what the run created (evidence.md).

## UI tests outside Pega
Write and run them when a Playwright tool or a UI-test skill is in the session; otherwise hand off to the UI tool's own skill (for example the model-testing skill) with: the requirement, the case type and path, stable locators (Constellation renders `data-testid`, vendor; identification must not use generated ids), test data and expected results. Browser control through an MCP is exploration, not a version-controlled test.

## Pipelines and quality gates
Deployment Manager tasks run PegaUnit (the branch task fails below 100 % in the archived 8.5 catalog; check the threshold of the candidate-system task in your Deployment Manager version), scenario tests and Application Tests as quality gates (official, Deployment Manager 8.5 task catalog, archived; built-in quality gates: [Deployment Manager service](https://academy.pega.com/module/deployment-manager-service/v1); vendor for Application Tests). Report gate results with the pipeline and deployment IDs.

## What no layer covers by itself
Performance, load, security, accessibility and external agent behaviour need their own tests; a functional pass says nothing about them.
