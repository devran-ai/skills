# Evidence, oracles and results

## Test oracle
The expected result comes from the requirement, acceptance criteria, an approved business rule or the user, never only from what the current implementation returns. If the implementation and the requirement disagree, show both and ask; do not weaken an assertion to make a test pass. An expected value changes only when the requirement itself changed on purpose: cite the changed requirement and say so in the result (Pega's own triage allows this case, vendor). A requirement without an expected result is a question for the business, not a guess.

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
