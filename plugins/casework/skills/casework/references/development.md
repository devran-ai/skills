# Development

Defect-to-fix and change work: understand, find the cause, change the right rule, test the change. Offline diagnosis and live writing are separate modes; say which one you are in.

## Offline mode
Pasted exports, logs, screenshots or descriptions, or no connection: follow offline-analysis.md. Analyse the paste first; if a connection to that application exists, make the live check yourself. A fix not written in Pega stays `proposed`.

## Live mode
A connection is present and the task needs Pega: reads start at once; the light check in target-check.md runs before the first write. The user's request is the go-ahead for the work it names (work-and-results.md).

## Steps
1. **Understand.** The request and the requirement or defect. Live: `get-application`, then the case type and rules involved (`search`, `list-rules`, `get-rule`); Pega's `methodology-explain-application` or `methodology-explore-case-type` for a new area, `methodology-rule-explain` (read-only) for "why does this rule do X". If the application was delivered by Blueprint and is still in its Foundation stage, ask before a direct fix: Pega's `methodology-blueprint-delivered` says to refine the Blueprint and re-import instead of editing those rules (vendor). Label findings `observed`.
2. **Diagnose or design the change.** Defects: defect-to-fix.md. Features and refactoring: change-work.md. Both end with an impact list: rules to change, rules affected, tests to run.
3. **Scope.** The smallest change, the rules deliberately left alone, and the proving tests. Show it as a plan only when work-and-results.md §Plan, only when it helps applies.
4. **Apply.** Write as in work-and-results.md §Writing in Pega. Load `methodology-rule-authoring` and the rule-type guide, follow the flow they describe (ChangeRequest or branch), pause only where Pega asks the user. Read back every write and report every warning.
5. **Test.** Run the tests linked to the requirement plus the regression scope. `run-pegaunits` takes only a `branchID` (vendor, tool description): compare the returned test keys with the planned tests. A planned test missing from the result is `not run`, and the fix is not `verified` until it ran. Give the counts per result class, and the run ID if the result has one, in the answer (evidence.md). For tests outside the branch, see workflows.md Q4.
6. **Answer.** A change or test result: work-and-results.md §Change or test result, with the cause and its confidence. Otherwise result first: what was wrong, cause with confidence, what was not checked.

## Status
`proposed` (offline, or not written) → `applied` (written and read back) → `tested` (tests ran, counts given) → `verified` (reporting.md). A fix without a passing retest is never `verified`.
