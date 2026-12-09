# Defect to fix

From a reported defect or failed test to a verified fix. Live steps run on the target the light check found (target-check.md).

## 1 Pin the defect
Expected result and its source (requirement, acceptance criterion, approved rule, user), actual result, where it happens (case type, stage, step, role), and since when. No expected result means a question for the business, not a guess.

## 2 Reproduce
Prefer read-only evidence first: the failing test and its message, `get-case-details` and `get-case-assignments` of an affected case, `D_pyWorkHistory` through `run-data-page` for the case history (`methodology-retrieve-case-work-history`; parameter `CaseInstanceKey`). Create a case when reproduction needs it: tag it, and report its side effects (workflows.md Q6). Not reproduced = say so; do not fix blind.

## 3 Find the cause
1. Trace the path: case type → stage and process → flow → flow action → the rules it calls (`get-rule` with `detail="full"` where the runtime guide asks for it).
2. Use Pega's guides for the rule types on the path (`rules-rule-obj-flow`, `rules-rule-declare-decision-table`, `rules-rule-obj-when`, `rules-rule-obj-activity`, ...) to read them correctly.
3. Check rule resolution: `get-rule-resolve-handle` resolves a search handle to the effective key and returns the rule; it does not prove what runs for a given operator or circumstance. Also check circumstancing, withdrawn rules, and branch versus base.
4. State the cause with confidence (confirmed, strong, plausible, speculative) and the evidence. Two or more plausible causes: list them and how to tell them apart.

## 4 Impact analysis
- Rules to change, with `pzInsKey`.
- Rules that call or depend on them (`search` for references), other case types and applications on the same rules.
- Tests that cover them (workflows.md Q2 step 3).
- Data, integrations and UI views affected. Unknown dependencies are listed as not checked.
- A shared rule (many callers, subclasses, `Final`): confirm a wider impact with the user before the change.

## 5 Fix scope
Branch, the smallest change per rule, tests to add or update from the requirement, tests to rerun (the failing ones plus the regression scope), and what is deliberately not changed. A plan is shown only when work-and-results.md §Plan, only when it helps applies.

## 6 Apply and test
Load `methodology-rule-authoring` and the rule-type guide; write through the flow they describe (work-and-results.md §Writing in Pega); read back; report warnings. Then run the tests (`run-pegaunits`, or workflows.md Q4 for tests outside the branch). Status words: reporting.md. If tests still fail, keep going while each round makes progress; stop on no progress or the same failure twice, and report what was tried.

## Classifying causes
implementation defect · requirement gap or conflict · test defect (wrong setup or oracle) · data · configuration or environment · access. Only an implementation defect is fixed in rules; the others go back to their owner with evidence.
