# QA and test automation glossary

Last verified: 2026-11-17. Search this file for the terms in a draft (grep); do not load it whole. Vendor spelling wins in running text. A row marked unverified is likely, not checked: confirm it before a post depends on it.
## How to read this file

- **Write as**: the form to use in running text. Product names keep the vendor's casing even at the start of a sentence.
- **Avoid**: common misspellings or misuse.
- **Source**: a key from the source list below. A mark of **(unverified)** means the claim was not confirmed against an official page on the verification date. Treat it as likely, not checked.
- Definitions are short paraphrases, not quotes.

## Sources

| Key | Source | URL | Date |
|---|---|---|---|
| ISTQB | ISTQB Glossary app | https://glossary.istqb.org/ | Opened 2026-11-17. The app is JavaScript-only and could not be read automatically. ISTQB rows are paraphrased from the standard ISTQB terms and are marked **(verify in app)**. The newest release notes found were v3.7, dated 2022-09-30. Newer app releases exist (app v4.5, 2024 news item), so the current content version is **unverified**. |
| TC | Tricentis Tosca 2026.1 docs: Manage objects in Tosca Commander | https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/workspaces_objects.htm | 2026-11-17 |
| TC-R | Tosca 2026.1: Reusable TestStepBlocks / TestSheets / TestCase-Design | https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/reusable_teststepblocks.htm · https://docs.tricentis.com/tosca-2026.1/en-us/content/testcase_design/testsheets.htm · https://docs.tricentis.com/tosca-2026.1/en-us/content/testcase_design/create_testsheet_from_tc.htm | 2026-11-17 |
| TCL | Tosca Cloud glossary | https://docs.tricentis.com/tosca-cloud/en-us/content/glossary.htm | 2026-11-17 |
| PW | Playwright docs intro + release notes (newest listed: 1.65) | https://playwright.dev/docs/intro · https://playwright.dev/docs/release-notes | 2026-11-17 |
| PEGA-A | Pega Academy: Pega Infinity Studio and Pega AI Assistant (©2026, topic v1) | https://academy.pega.com/topic/pega-infinity-studio-and-pega-ai-assistant/v1 | 2026-11-17 |
| PEGA-R | Pega Academy release notes / Platform '26 material (via search) | https://academy.pega.com/node/72861 | 2026-11-17 (search summary, not read in full) |
| PEGA-U | docs.pega.com PegaUnit pages (v7.4 to v8.5) | https://docs.pega.com/sites/default/files/help_v85/designer-studio/testing-rules/test-cases/ds-pegaunit-testing-con.htm | 2026-11-17 |
| PEGA-S | Pega support: Constellation cases in Dev Studio / Infinity Studio | https://support.pega.com/support-doc/ui-kit-migrated-cases-do-not-render-correctly-in-infinity-studio | 2026-11-17 (search summary) |
| GHA | GitHub Docs: Understanding GitHub Actions | https://docs.github.com/en/actions/get-started/understand-github-actions | 2026-11-17 |
| ADO | Microsoft Learn: Key Azure Pipelines concepts (ms.date 2026-03-10) | https://learn.microsoft.com/en-us/azure/devops/pipelines/get-started/key-pipelines-concepts | 2026-11-17 |
| IND | Common industry usage (Fowler, Ministry of Testing, vendor blogs). Not checked against a single authority. | — | — |

---

## 1. Testing fundamentals (ISTQB vocabulary)

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| software testing | software testing; testing | Activities that find defects and evaluate the quality of a work product. | "QA" when you mean testing only | ISTQB (verify in app) |
| quality assurance | quality assurance (QA) | Process-focused activities that give confidence quality requirements will be met. | Using QA as a synonym for testing | ISTQB (verify in app) |
| quality control | quality control (QC) | Product-focused activities that check whether quality requirements are met. | Mixing it up with QA | ISTQB (verify in app) |
| test case | test case | Preconditions, inputs, actions, expected results and postconditions for a test condition. | "testcase" (one word) in generic text | ISTQB (verify in app) |
| test condition | test condition | A testable aspect of a component or system. | Calling it a test case | ISTQB (verify in app) |
| test basis | test basis | The knowledge used for test analysis and design, such as requirements or user stories. | "test base" | ISTQB (verify in app) |
| test oracle | test oracle | The source that sets the expected result. | "oracle" alone with non-testers | ISTQB (verify in app) |
| test suite | test suite | A set of test scripts or test procedures run together. | "test set" as a synonym in formal text | ISTQB (verify in app) |
| test script | test script | A sequence of instructions for running a test, usually automated. | Using it for a manual checklist | ISTQB (verify in app) |
| test procedure | test procedure | A sequence of test cases in execution order, with set-up and wrap-up. | — | ISTQB (verify in app) |
| test level | test level | A group of test activities organised together: component, integration, system, acceptance. | Mixing up levels and test types | ISTQB (verify in app) |
| test type | test type | Test activities aimed at a quality characteristic, such as functional, performance or security. | — | ISTQB (verify in app) |
| component testing | component testing (unit testing) | Testing an individual component in isolation. ISTQB uses "component testing" and lists "unit testing" as a synonym. | Treating the two as different levels | ISTQB (verify in app) |
| integration testing | integration testing | Testing the interfaces and interactions between components or systems. | "integrations testing" | ISTQB (verify in app) |
| system testing | system testing | Testing a whole system against its requirements. | — | ISTQB (verify in app) |
| acceptance testing | acceptance testing; user acceptance testing (UAT) | Testing whether a system meets user needs and is ready to be accepted. | "UAT testing" (redundant) | ISTQB (verify in app) |
| regression testing | regression testing | Testing that changes have not broken existing behaviour. | "regression" as shorthand for re-testing | ISTQB (verify in app) |
| confirmation testing | confirmation testing (re-testing) | Re-running failed tests to confirm a fix. | Calling it regression testing | ISTQB (verify in app) |
| smoke test | smoke test | A small set of tests that checks the main functions work. | "sanity" and "smoke" used interchangeably without saying so | ISTQB (verify in app) |
| exploratory testing | exploratory testing | Testing in which the tester designs and runs tests on the fly, using what they learn. | "ad hoc testing" (ISTQB treats these differently) | ISTQB (verify in app) |
| error | error (mistake) | A human action that produces a wrong result. | Using "error" for a failure seen in production | ISTQB (verify in app) |
| defect | defect (bug, fault) | A flaw in a work product. | "bug" in formal reports when the client uses "defect" | ISTQB (verify in app) |
| failure | failure | An event in which a system does not do what is expected. Chain: error, then defect, then failure. | Using defect and failure as synonyms | ISTQB (verify in app) |
| root cause | root cause | The source of a defect; removing it prevents the defect from recurring. | — | ISTQB (verify in app) |
| test coverage | coverage | The degree, in percent, to which coverage items are exercised by a test suite. | Saying "100% coverage" without naming the coverage item | ISTQB (verify in app) |
| statement coverage | statement coverage | The share of executable statements exercised. | Calling it "code coverage" with no qualifier | ISTQB (verify in app) |
| branch coverage | branch coverage | The share of branches exercised. | — | ISTQB (verify in app) |
| equivalence partitioning | equivalence partitioning | A black-box technique that splits inputs into partitions that behave the same. | "equivalence class testing" in ISTQB contexts | ISTQB (verify in app) |
| boundary value analysis | boundary value analysis (BVA) | A black-box technique that tests at the edges of partitions. | — | ISTQB (verify in app) |
| decision table testing | decision table testing | A technique that tests combinations of conditions and their outcomes. | — | ISTQB (verify in app) |
| state transition testing | state transition testing | A technique that tests the states and transitions of a system. | — | ISTQB (verify in app) |
| static testing | static testing | Testing without running the code, such as reviews and static analysis. | Saying "static analysis" when you mean reviews | ISTQB (verify in app) |
| test strategy | test strategy | The general approach to testing at organisation or programme level. | Using it as a synonym for "test plan" | ISTQB (verify in app) |
| test plan | test plan | The objectives, resources and schedule for testing a specific project or level. | — | ISTQB (verify in app) |
| test approach | test approach | How a test strategy is put into practice for one project. | — | ISTQB (verify in app) |
| risk-based testing | risk-based testing | Testing that is chosen, prioritised and scoped by product risk. | "risk based testing" (no hyphen) | ISTQB (verify in app) |
| shift left | shift left (noun); shift-left testing (adjective) | Doing test activities earlier in the life cycle. | "shift-left" as a verb | ISTQB (verify in app) / IND |
| shift right | shift right; shift-right testing | Testing and monitoring in or near production. | — | IND |
| test environment | test environment | The hardware, software and data needed to run tests. | — | ISTQB (verify in app) |
| test data | test data | Data needed to run tests. Always say whether it is synthetic or masked. | Implying production data is fine | ISTQB (verify in app) |
| test harness | test harness | The stubs, drivers and tools that run tests. | — | ISTQB (verify in app) |
| test double | test double; stub; mock; fake; spy | A stand-in for a real component during a test. A mock checks calls; a stub only returns values. | "mock" for every test double | IND (Fowler / Meszaros) |
| end-to-end testing | end-to-end testing (E2E) | Testing a full user journey across the system. | "end to end" (no hyphens) as an adjective | IND |
| flaky test | flaky test | A test that passes and fails on unchanged code and test. | "random failure" | IND (not confirmed as an ISTQB entry) |
| false positive / false negative | false positive; false negative | A test that reports a defect that does not exist / misses a real one. | Swapping the two | ISTQB (verify in app) |
| test pyramid | test pyramid | Model: many fast low-level tests, fewer UI tests. Mike Cohn; popularised by Martin Fowler. | "testing pyramid" is fine, but pick one form | IND |
| testing trophy | testing trophy | Model that weights integration tests most (Kent C. Dodds). | — | IND |
| test-driven development | test-driven development (TDD) | Write a failing test first, then the code. | "test driven" without the hyphen | ISTQB (verify in app) |
| behavior-driven development | behavior-driven development (BDD); UK texts: behaviour-driven | Specifying behaviour as examples that all roles agree on. | Treating BDD as a tool, or as Cucumber | ISTQB (verify in app) / IND |
| Gherkin | Gherkin; Given / When / Then | The structured language for BDD scenarios. | "gherkin" in lower case | IND (Cucumber docs, not re-checked) |
| acceptance criteria | acceptance criteria (plural), acceptance criterion (singular) | Conditions a user story must meet to be accepted. | "acceptance criterias" | ISTQB (verify in app) |
| Definition of Done | Definition of Done (DoD) | The team's shared checklist for finished work (Scrum). | "definition of done" in lower case when you mean the Scrum artefact | IND (Scrum Guide, not re-checked) |
| TMMi | TMMi | Test Maturity Model integration. | "TMMI", "TMM-i" | IND (TMMi Foundation, not re-checked) |
| ISO/IEC 25010 | ISO/IEC 25010 | Product quality model (characteristics such as reliability or security). | "ISO 25010" in formal text | IND (not re-checked) |
| ISO/IEC/IEEE 29119 | ISO/IEC/IEEE 29119 | Software testing standard series. | "ISO 29119" in formal text | IND (not re-checked) |

## 2. Delivery, reliability and metrics

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| CI/CD | CI/CD; continuous integration; continuous delivery | CI builds and tests on every push; CD builds, tests and deploys to test and production environments. | "CI-CD"; using "continuous deployment" for delivery | ADO |
| DevOps | DevOps | Practices that join development and operations. | "Devops", "DEVOPS" | IND |
| DORA metrics | DORA metrics; deployment frequency, change lead time, change fail rate, failed deployment recovery time | Delivery performance measures from the DORA research programme. Older names: "lead time for changes", "mean time to restore (MTTR)". | Mixing old and new names in one text | IND (dora.dev, not fetched; verify current names) |
| SLO / SLI / SLA | SLO, SLI, SLA | Objective (target), indicator (measure), agreement (contract). | Using SLA when you mean an internal target | IND (Google SRE book, not re-checked) |
| observability | observability | Ability to understand a system's state from its outputs (logs, metrics, traces). | Using it as a synonym for monitoring | IND |
| chaos engineering | chaos engineering | Controlled experiments that inject failure to build confidence in resilience. | "chaos testing" in formal text | IND |
| blast radius | blast radius | The scope of impact a change or experiment can have. | — | IND |
| contract testing | contract testing; consumer-driven contract testing | Tests that check two services agree on their interface. | Calling it integration testing | IND |
| mutation testing | mutation testing | Changing code on purpose to see if the tests catch it. | — | IND |
| performance testing | performance testing; load testing; stress testing | Load = expected volume; stress = beyond limits. | Using "load test" for all three | ISTQB (verify in app) |
| accessibility testing | accessibility testing; WCAG 2.2 | Testing that people with disabilities can use the product. | "a11y" with non-technical readers | IND (W3C, not re-checked) |

## 3. Playwright

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| Playwright | Playwright | Microsoft's browser automation library and test framework. | "PlayWright", "playwright" in prose | PW |
| Playwright Test | Playwright Test; package `@playwright/test` | The end-to-end test framework and test runner. | "Playwright Test Runner" as a product name | PW |
| test runner | test runner | The part that finds, runs and reports tests. | — | PW |
| locator | locator; `getByRole()` | The way Playwright finds elements at the moment of each action. | "selector" when you mean a locator object | PW |
| fixtures | fixtures | Set-up objects (such as `page`) that each test gets in isolation. | "hooks" for fixtures | PW |
| web-first assertions | web-first assertions | Assertions that retry until the condition is met or the timeout expires. | "auto-assertions" | PW |
| auto-waiting | auto-waiting | Playwright waits for elements to be actionable before acting. | "auto wait", adding manual sleeps | PW |
| Trace viewer | Trace viewer (docs use lowercase "v") | A GUI to step through a recorded test run. | "Trace Viewer" if you follow the docs strictly | PW |
| UI Mode | UI Mode | Interactive mode for running and debugging tests. | "UI mode" | PW |
| Codegen / test generator | Codegen; test generator | Records actions in the browser and writes test code. | "Code gen" | PW |
| projects | projects | Configured groups of tests, for example one per browser. | — | PW |
| isolation / browser context | browser context | An isolated, incognito-like browser session per test. | "new browser per test" | PW |
| HTML Reporter | HTML Reporter | The built-in HTML report. | — | PW |
| browsers | Chromium, Firefox, WebKit | The three engines Playwright supports. | "Safari" when you mean WebKit; "Chrome" when you mean Chromium | PW |
| supported languages | TypeScript/JavaScript (Node.js), Python, Java, .NET | Playwright bindings. | ".Net", "C#" as the product binding name | PW |
| Playwright MCP | Playwright MCP server; `playwright-cli` | Bundled since 1.62 (`npx playwright mcp`, `npx playwright cli`). | "Playwright AI" | PW (release notes 1.62) |
| Playwright Test Agents | Playwright Test Agents: planner, generator, healer | AI agents for planning, generating and repairing tests (since 1.56). | "Playwright Agents" | PW (release notes 1.56) |
| current version | Playwright 1.65 (newest listed on 2026-11-17) | — | Quoting a version without a date | PW |

## 4. Tricentis Tosca

Two Tosca products use different conventions. **Tosca Commander** (the desktop/on-premises product, docs version 2026.1) uses CamelCase object names. **Tosca Cloud** uses plain lower-case words. Match the product you are writing about.

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| Tricentis Tosca | Tricentis Tosca; Tosca | Tricentis' model-based test automation product. | "TOSCA" (that is also an OASIS cloud standard) | TC |
| Tosca Commander | Tosca Commander | The desktop workspace client. | "Tosca Studio" | TC |
| Tosca Cloud | Tosca Cloud | Tricentis' SaaS version of Tosca. | Assuming Commander terms apply | TCL |
| TestCase | TestCase (Commander) / test case (Cloud) | A sequence of TestSteps that defines the test flow. | "Testcase", "Test Case" in Commander text | TC; TCL |
| TestStep / XTestStep | TestStep; XTestStep | One step of a TestCase, built from a Module. XTestSteps come from XModules. | "Test Step" | TC |
| TestStepValue | TestStepValue | A parameter of a TestStep; it tells the step what to do. | "Test Step Value" | TC |
| Module / XModule | Module; XModule | The technical model of part of the application under test. XModules use Engines 3.0. | "module" lower case in Commander text | TC |
| ModuleAttribute / XModuleAttribute | ModuleAttribute; XModuleAttribute | One control or field in a Module; becomes a TestStepValue. | — | TC |
| ExecutionList / ExecutionEntry | ExecutionList; ExecutionEntry | A list of TestCases to run, and one entry in it. | "Execution List" | TC |
| TestMandate | TestMandate | An object in the ExecutionLists section for grouped, distributed work. | — | TC (definition **unverified**) |
| Business TestCase | Business TestCase | A TestCase grouping in business terms. | — | TC |
| TestCase Template | TestCase Template | A TestCase that is driven by test data from TestCase-Design. | "Template TestCase" | TC |
| TestCase-Design | TestCase-Design (with hyphen) | The section for designing test data and combinations; needs a licence. | "TestCaseDesign", "Test Case Design" | TC-R |
| TestSheet | TestSheet | A TestCase-Design object with Attributes and Instances. | "Test Sheet" | TC-R |
| TestStepLibrary / Reusable TestStepBlock | TestStepLibrary; Reusable TestStepBlock | Shared step sets; a change updates every reference. | "reusable block", "RTB" in prose | TC-R |
| ActionMode | ActionMode; values such as Input, Verify | Sets what a TestStepValue does. | "Action Mode" (Commander); Cloud writes "action mode" | TC-R; TCL |
| Requirements | Requirements (Requirements Management AddIn) | Requirement objects linked to TestCases. | — | TC |
| Tosca Cloud objects | test case, test step, module, playlist, agent, reusable test step, Elastic Execution Grid (E2G) | Cloud terms. A "playlist" is a batch of test cases run together. | Commander CamelCase in Cloud text | TCL |
| TCShell / TCAPI | TCShell; TCAPI | Command-line shell and API for Tosca Commander. | "TC Shell" | (unverified; not re-checked) |
| DEX | DEX (Distributed Execution) | Tosca's distributed run setup. | — | (unverified) |
| Vision AI | Tosca Vision AI | AI-based UI recognition. | — | (unverified) |

## 5. Pega

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| Pega | Pega; Pegasystems (company) | Low-code platform vendor. | "PEGA", "PegaSystems" | PEGA-A |
| Pega Platform | Pega Platform; release style Pega Platform '25 / '26 | The core platform. Pega writes releases with an apostrophe year. | "Pega 25", "Pega v25" | PEGA-A; PEGA-R |
| Pega Infinity | Pega Infinity; Pega Infinity '25 | Pega's product suite name. | — | PEGA-R |
| App Studio / Dev Studio | App Studio; Dev Studio | The low-code and developer authoring environments. | "AppStudio", "Designer Studio" (old name) | PEGA-S |
| Infinity Studio | Pega Infinity Studio | One workspace that combines App Studio and Dev Studio tools. Academy release notes link it to Pega Platform '26; the Infinity Studio page itself gives no version. | Saying App Studio is "removed" without a source | PEGA-A; PEGA-R |
| Pega Blueprint | Pega Blueprint | AI-assisted application design and prototyping. "GenAI Blueprint" appears only in URLs. | "Pega GenAI Blueprint" as the product name | PEGA-A |
| Pega GenAI | Pega GenAI | Pega's family of generative AI features. | "Pega Gen AI" | PEGA-A |
| Pega AI Assistant | Pega AI Assistant | Conversational interface in Infinity Studio. | "Pega Copilot" | PEGA-A |
| Constellation | Constellation (UI architecture); Traditional UI / UI Kit (older) | Pega's current UI architecture. Constellation case types are mainly built in App Studio. | "Constellation UI Kit" | PEGA-S |
| case / case type | case; case type (lower case in prose) | A unit of work and its template (stages, steps, processes). | "Case Type" capitalised mid-sentence, unless quoting the UI | PEGA-S / IND |
| stage / step / process | stage; step; process | Building blocks of a case life cycle. | — | IND (Pega Academy, not re-checked) |
| rule / ruleset | rule; ruleset | Pega's configuration units and their versioned containers. | "rule set" | IND (not re-checked) |
| data page | data page | A cached data source in Pega. | "datapage" | IND (not re-checked) |
| PegaUnit | PegaUnit (v7.4 docs) / Pega unit test case (v8.1+ docs) | Pega's built-in unit testing of rules and case types. Needs at least one assertion. | Mixing both forms in one text | PEGA-U |
| low-code | low-code | Building apps with visual configuration instead of hand-written code. | "low code" as an adjective; "no-code" (different meaning) | IND |
| Deployment Manager | Pega Deployment Manager | Pega's CI/CD orchestration application. | — | (unverified) |

## 6. GitHub Actions

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| GitHub Actions | GitHub Actions (product, plural) | GitHub's CI/CD platform. | "Github Actions", "GitHub Action" for the product | GHA |
| workflow | workflow; files in `.github/workflows` | An automated process of one or more jobs, defined in YAML. | "pipeline" in GitHub-specific text | GHA |
| event | event | An activity that triggers a workflow run (push, pull request, schedule, manual). | "trigger" as the GitHub term | GHA |
| job | job | A set of steps that run on the same runner; parallel by default. | — | GHA |
| step | step | A shell script or an action, run in order within a job. | — | GHA |
| action | action | A reusable unit for a task, often from GitHub Marketplace. | Confusing "action" with "workflow" | GHA |
| runner | runner; GitHub-hosted runner; self-hosted runner | A server that runs one job at a time. | "agent" (Azure term) | GHA |
| matrix | matrix (strategy) | Runs the same job for each combination of variables. | — | GHA |
| reusable workflow | reusable workflow | A workflow called from another workflow. | "workflow template" (different feature) | GHA |
| artifact / environment / secrets | artifact; environment; secret | Files kept from a run; a deployment target with rules; an encrypted value. | — | (not defined on the official page; unverified) |

## 7. Azure DevOps

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| Azure DevOps | Azure DevOps; Azure DevOps Services (cloud) / Azure DevOps Server (on-premises) | Microsoft's DevOps suite. | "Azure Devops", "ADO" with non-technical readers | ADO |
| Azure Pipelines | Azure Pipelines | The CI/CD service in Azure DevOps. | "Azure Pipeline" for the service | ADO |
| pipeline | pipeline; YAML pipeline; Classic pipeline | A workflow for build, test and deploy, made of stages, jobs and steps. | "build definition" (old) | ADO |
| stage | stage | A logical boundary (build, test, production); stages run in sequence by default. | — | ADO |
| job | job | Steps that run in sequence on the same agent; can be agentless. | — | ADO |
| step / task / script | step; task; script | A step is a task (prepackaged) or a script (custom code). | Using "task" for every step | ADO |
| agent | agent; Microsoft-hosted agent; self-hosted agent | Infrastructure that runs one job at a time. | "runner" (GitHub term) | ADO |
| trigger | trigger | An event that starts a pipeline. | — | ADO |
| run | run | One execution of a pipeline. | "build" for every run | ADO |
| artifacts vs Azure Artifacts | pipeline artifacts; Azure Artifacts (package feeds) | Files a run publishes vs the package-feed service. Microsoft separates them. | Using "Azure Artifacts" for build output | ADO |
| environment | environment | Resources a pipeline deploys to. | — | ADO |
| approvals and checks | approvals and checks | Validations needed before a stage runs. | "gates" without saying it is the Classic term | ADO |
| Library / variable group | Library; variable group; secure file | Shared values and files for pipelines. | — | ADO |
| Azure Test Plans | Azure Test Plans | Manual and exploratory test management in Azure DevOps. | "Test Plans" alone at first mention | (unverified; not re-checked) |

## 8. AI-assisted testing

| Term | Write as | Definition | Avoid | Source |
|---|---|---|---|---|
| AI-assisted testing | AI-assisted testing | Testing in which AI helps design, write or maintain tests, with human review. | "AI testing" (ambiguous: testing *of* AI vs testing *with* AI) | IND |
| large language model | large language model (LLM) | A model trained on text that generates text. | "the AI" as if there is one | IND |
| AI agent | AI agent; agentic | A model that plans and calls tools to reach a goal. | "autonomous" without saying who approves | IND |
| MCP | Model Context Protocol (MCP); MCP server | Open protocol that connects AI tools to data and actions. | "MCP API" | PW (MCP server); IND |
| hallucination | hallucination; or plainly "made-up output" | Confident output that is not true. | Using it for every model mistake | IND |
| self-healing tests | self-healing tests | Tests that repair broken locators automatically. Say what is healed and who reviews it. | Promising "zero maintenance" | IND |
| test generation | AI-generated tests; test generation | Tests drafted by a model from specs, code or recordings. | Claiming coverage without review | IND |
| human in the loop | human in the loop (HITL) | A person approves or corrects AI output. | — | IND |

---

## Where vendors and standards disagree

1. **test case vs TestCase.** ISTQB and Tosca Cloud write "test case" (two words, lower case). Tosca Commander writes "TestCase", "TestStep", "ExecutionList". Pega writes "test case" in "Pega unit test case". Rule: use "test case" in generic text; use "TestCase" only when you mean the Tosca Commander object. (ISTQB, TC, TCL, PEGA-U)
2. **Tosca against itself.** Commander uses "Module", "ActionMode"; Cloud uses "module", "action mode", and adds "playlist" where Commander has "ExecutionList". (TC, TCL)
3. **TestCase-Design.** Tosca docs hyphenate the section name ("Work with TestCase-Design"). The variant without the hyphen is common but not the official form. (TC-R)
4. **PegaUnit vs Pega unit.** v7.4 docs say "PegaUnit test cases"; v8.1+ docs say "Pega unit test cases". The Academy still uses "PegaUnit API". Pick one form per text; "PegaUnit" is the more recognisable. (PEGA-U)
5. **Trace viewer.** The Playwright docs write "Trace viewer"; much community writing uses "Trace Viewer". (PW)
6. **unit vs component testing.** ISTQB's main term is component testing; most developers and the Playwright and Pega docs say unit testing. (ISTQB, verify in app)
7. **workflow vs pipeline, runner vs agent, event vs trigger.** GitHub Actions: workflow / runner / event. Azure Pipelines: pipeline / agent / trigger. Do not mix them in one sentence. (GHA, ADO)
8. **artifact.** In Azure DevOps, "pipeline artifacts" and the "Azure Artifacts" service are different things. (ADO)
9. **behavior vs behaviour.** ISTQB (English) and Cucumber use US spelling; UK writing uses "behaviour-driven". Pick one spelling for your whole channel. (IND)
10. **App Studio / Dev Studio vs Infinity Studio.** Academy release notes describe Infinity Studio as taking their place in Platform '26; the Infinity Studio topic page only says it "combines" their tools. Write "combines" unless you cite the release notes. (PEGA-A, PEGA-R)

## Jargon to avoid with non-technical readers

| Jargon | Plain alternative |
|---|---|
| regression testing | checking that old features still work after a change |
| flaky test | a test that sometimes passes and sometimes fails for no real reason |
| test coverage | how much of the product our tests check |
| shift left | testing earlier, while the work is still cheap to change |
| shift right | checking quality in the live system |
| CI/CD, pipeline | the automatic build-and-release line |
| runner, agent | the machine that runs the tests |
| locator, selector | how the test finds a button or field on the screen |
| E2E test | a test that follows a full customer journey |
| test double, mock, stub | a stand-in for a system we do not want to call in a test |
| defect escape rate | bugs that customers found before we did |
| change fail rate | how often a release causes a problem |
| MTTR / recovery time | how fast we fix things when they break |
| SLO | the reliability target we promise ourselves |
| observability | being able to see what the system is doing |
| blast radius | how many users a problem can reach |
| chaos engineering | breaking things on purpose, safely, to learn |
| low-code | building apps mostly by configuration instead of code |
| case type (Pega) | a type of business process, such as a claim or an application |
| TestCase, Module (Tosca) | a test, and the model of the screen it uses |
| LLM | the AI model |
| hallucination | the AI made something up |
| MCP | a standard way to connect AI to other tools |
| human in the loop | a person checks before it goes live |
| TMMi, ISO/IEC 25010 | an industry maturity model / quality standard (name it once, then explain) |
