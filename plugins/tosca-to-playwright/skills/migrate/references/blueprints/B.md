# Blueprint B: BDD (Gherkin) on Blueprint A for {{workspace}}

**What it is.** Scenarios are Gherkin `.feature` files, run by playwright-bdd 9.2.1 on the Playwright Test runner (peer `@playwright/test` ≥ 1.44; proven with 1.65.0). Everything below the steps is A: the Pega layer, screens, fixtures, projects per Tosca configuration, the gate, CI and the proof levels.

**Choose it when:**
- business analysts or product owners read or write the scenarios;
- Requirements and TestCase-Design are actively used.

Signals in this workspace: {{signalsForB}}.

**Not when:** nobody outside the test team reads the scenarios. Then the extra layer only adds maintenance.

## How the Tosca TestCases become scenarios
- **Precondition → Given:** for example "I am signed in as" a persona, through the Pega sign-in with its identity check.
- **Process → one When:** a generated business flow in `src/flows/<case type>/`. It holds the Tosca steps, including their WaitOn and Verify checks. The Tosca values that differ between TestCases are the step's data table, named as in Tosca. A platform step at the end, such as a Pega panel action, becomes its own step.
- **Trailing Verify steps → Then:** one step per check, named after the field: "the current stage is …". The Tosca TestStep name stays as a comment above it.
  - Common Tosca patterns read as business phrases: "is empty" (Pega shows a dash), "is not empty", "is not "Declined"", "shows the amount "110.80"", "shows an amount other than "0.00"", "starts with "Credit Officer"". The regular expression stays in the step definition; other patterns keep a generic "matches" step.
  - Tosca date expressions in data tables read as words, for example "today minus 18 years plus 1 day (format MM/dd/yyyy)", and the step converts them back exactly.
- **A scenario that is one reused block** (for example a sign-in that must fail) shows it as the action (When), with a comment listing the Tosca checks the block makes.
- **Outlines:** TestCases with the same steps form one Scenario Outline. The Examples rows keep the Tosca TestCase names as test titles, and the Tosca id and path as annotations, so results, compare and the ledger work as in A.
- **Not carried over:** reads of an "actual" value into a buffer that nothing reads again (a Tosca report entry). They are listed in `changes.md`.

Steps are declarative: no clicks, no locators, no field-by-field steps. They are never generated one-to-one from Tosca steps.

## Folder tree (generated for this workspace, additions to A)
```
{{bddFiles}}
src/fixtures/bdd.ts       playwright-bdd's test merged with the framework fixtures
src/support/bdd.ts        data table helper and the flow context type
src/support/tosca-ids.ts  test title -> Tosca id and path
```
`.features-gen/` holds the test files that `bddgen` writes before every run. It is git-ignored, and `npm test` runs `bddgen` first.

## Sample: the generated feature
```gherkin
{{bddFeature}}
```

## Sample: the generated step definitions (one line each)
```ts
{{bddSteps}}
```

## Proof levels in B
- **L1 builds:** types, lint, `bddgen` (a step without a definition fails here), listed.
- **L2 complete:** each scenario is expanded into the code it runs: Then steps, its flows and blocks. Every Tosca check must be counted.
- **L3 oracle:**
  - a Then value is changed in a copy of the feature;
  - other checks are changed in place in their step definition or flow, and restored afterwards;
  - the test must fail.
- **L4–L6:** as in A. A failure names the Tosca step: the flow's step comment, or the comment above the Then step.

## Trade-offs
- **Strengths:**
  - business-readable living documentation;
  - one scenario per behaviour;
  - reviews by non-developers.
- **Costs:**
  - a second layer to maintain (step wording must stay consistent);
  - one more dependency with a single maintainer (playwright-bdd, MIT);
  - `bddgen` before each run.
- **Team skills:** Gherkin discipline, plus everything in A.

## References
- https://vitalets.github.io/playwright-bdd/ (configuration, Playwright-style steps, fixtures, projects)
- https://cucumber.io/docs/gherkin/reference/
