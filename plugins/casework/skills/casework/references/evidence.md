# Evidence, oracles and results

## Test oracle
The expected result comes from the requirement, acceptance criteria, an approved business rule or the user, never only from what the current implementation returns. If the implementation and the requirement disagree, show both, write the expected result from the requirement and say that the test fails until the rule is fixed; ask only when the requirement itself is unclear or may be out of date (below). Do not weaken an assertion to make a test pass. An expected value changes only when the requirement itself changed on purpose: cite the changed requirement and say so in the result (Pega's own triage allows this case, vendor). A requirement without an expected result is a question for the business, not a guess.

### Find the source first
The user often names only the rule. Look for the requirement before you write an expected result or call a rule correct; this is a read, so do not ask first:
1. Files: list the working folder from its root, all levels (every file, not a search for the rule's name, and not only the folder of the named file: requirements often sit in another one). Then read what can hold requirements: stories, specs, acceptance criteria, policies, a test plan. A long list: narrow it to documents outside tool and dependency folders.
2. Pega, when connected: the rule's own description, the application description (`get-application`), the linked user stories (spec-driven.md).
3. What the user said earlier in this conversation.

Then compare the rule with the source, condition by condition, boundaries included (`>` against `at least`, `<` against `at most`), and name every difference first in the answer.
- **They agree:** say which source you used, with its date, version or status when it has one, in one line.
- **They differ, and nothing suggests the source is old:** expected results follow the source. Asked for a suite that passes: give the correct tests, say which ones fail until the rule is fixed, and give the fix. Leaving those tests out without saying so hides the defect.
- **No source found:** only after the working folder was listed from its root. Say exactly where you looked, never more than you listed, and that the expected results only describe what the rule does now, so a pass does not prove the rule is right. Give the tests anyway, and name the boundaries the user should confirm.
- **The source may be out of date** (it is a draft, the rule cites a newer version of it, or a note on the rule names a later decision): nobody can tell from the files which value holds, so do not call either one the defect and do not propose to change the rule back. Say that the source may be outdated, ask which value holds, and mark the scenarios between the two values `to confirm` with the result for each answer. A note on the rule is a reason to ask, not proof of the decision. A rule that is only newer than its source is normal and no such sign.
- **Two sources differ:** show both and ask which one holds.

## Coverage matrix
One row per requirement or decision path:

| Requirement / path | Layer | Existing test | New test | Expected result and source | Status |
|---|---|---|---|---|---|

Find existing tests first (workflows.md Q2) and do not duplicate them. Coverage is the share of rows with a verified test, not a test count.

## Run record
When the user asks for a run record, a file they name (or the answer) holds: environment and application, branch, operator context, requirement IDs, test IDs and versions, run or execution ID, start time, counts per result class, failing test and message, and the evidence link. No secret values (tokens, passwords, client secrets). Retention follows the client's policy.

## Data ownership and cleanup
Tag data the run creates (a run ID in a label or description field the team allows). Clean up data with that tag; shared or pre-existing data only on an explicit request that names it. Branch isolation covers rules, not runtime cases: a case created in a test stays until it is cleaned up. Emails, integrations and SLAs started by a case are side effects; check them before creating cases.

## Review of a change set
A review names what it covered: the target, the rule `pzInsKey` values, the branch, the before and after of the changed fields, and the test evidence. Local checksums do not replace Pega's own locking or version checks. The agent does not approve its own change on its own initiative (work-and-results.md §Approve, merge and delete).

Result classes and status words: reporting.md. Retries, timeouts and concurrency: work-and-results.md.
