# Features and refactoring

New behaviour or a cleaner design, built through Pega's own authoring flow.

## Before building
1. Acceptance criteria exist and are testable; if not, get them first (design.md covers writing them).
2. Look for reuse before creating: `search` for existing rules, data objects and case types; Pega's Express practice favours reuse (official, Pega Academy).
3. Pick the rule types the change needs and load their guides (`get-skill rules-...`); for case and data structure use `methodology-case-data-modeling`, for integrations `methodology-integration`, for a security scan `methodology-application-security` (a scan with hard rules, not a build guide: only targets the user confirms, secrets masked, an HTML report).
4. Impact list as in defect-to-fix.md step 4.

## Building
Scope: the rules to create or update, the branch, tests from the acceptance criteria, and the run. Follow `methodology-rule-authoring` and the flow it describes (work-and-results.md §Writing in Pega): create or update in the branch or through the ChangeRequest, read back, report warnings, then run the tests. Show a short plan first only when the user asks, or when the work is large or the target unclear (work-and-results.md).

One change, then run: after each rule change run its tests at once and do not batch several changes before a run (vendor, `methodology-rule-authoring`).

## Refactoring
Behaviour stays the same: run the covering tests before and after; no test change except added tests. If coverage is missing, add tests first and say so in the result.

## Review of the branch
For a review request, enumerate the branch rules (`D_pxBranchForAI`), review with `methodology-rule-review` and `D_pxRuleReview`, and report warnings and guidelines per rule. A review in the same session as the change is not an independent review. Approval and merge: work-and-results.md §Approve, merge and delete.
