# Verification and review protocol

Read at Step 4.

## Order

1. **Pin the revision.** `SHA=$(git -C <worktree> rev-parse HEAD)`. Every check and the review refer to this commit. A new commit by anyone means a new run.
2. **Execution first — by you, on that commit.** Run build, lint, typecheck and tests in the worker's worktree with output to a log and the exit code kept:
   ```
   cd <worktree> && mkdir -p .aidd && ( <command> ) > .aidd/check-<sha8>.log 2>&1; echo "exit=$?"; tail -n 40 .aidd/check-<sha8>.log
   ```
   The exit code decides: non-zero is red even when the tail looks clean (the failure may be above the tail; read the log there, for example with `grep -n -i -E "fail|error" … | head`). Never pipe the command itself into `tail`, `head` or `grep`: that replaces its exit code. Never accept the author's claimed output alone. Red → the failure summary back to the author; this counts as a round. No LLM review on red code.
3. **Scope check.** `git -C <worktree> diff <default>...$SHA --stat`, compared with the declared file set. Read hunks only for files outside scope or where a failure points. Out of scope → back to the author.
4. **Independent review**, when required (Step 4 of SKILL.md): start a **new** `reviewer` each round, on a model different from the author's, with the model and effort from `routing.md`. Risk 2: effort `high`, and the brief adds the security check line below. A separate `security-reviewer` only for a concrete specialist need, in parallel with the reviewer.

No test suite, or docs/config-only change: use the substitute evidence named at intake (build, lint, a repro command, rendered output), record its exit code, and mark the result `partial — no automated tests` unless `test-engineer` added tests.

## Reviewer brief

Give only this. Never include the author's report, reasoning, or your opinion of the change.

```
Review T-XXX at commit <sha>.
Acceptance criteria: <paste them>
Change: branch <refs/heads/…>, worktree <path>. Review the real diff yourself: `git -C <path> diff <default>...<sha>`; read the changed files where needed.
Orchestrator's check run on <sha>: <command> → exit <code>, <pass/fail summary>
Run additional tests only inside the worktree path above, never in the main checkout; keep their exit codes.
[Risk 2 only] Also check the security scenarios for this change: authentication and authorization, secrets, input validation at trust boundaries, injection, data exposure, and permissions.
Your job is to find what is wrong or missing, not to agree.
Return only: the commit you reviewed, BLOCKER and MAJOR findings in the format of your agent definition, MINORs as one short line each, and the verdict line (≤ 800 tokens).
```

No git: give the reviewer the list of changed files and your check run instead of a branch/diff; it reviews in place without running anything that writes.

## Judging findings (you are the arbiter)

- **Valid and in scope, BLOCKER or MAJOR** → fix list.
- **Valid MINOR** → collect for the user; never start a round for MINORs alone.
- **Invalid** (no concrete failure scenario, out of scope, taste) → reject; note the reason in the spec's review log.
- A review of a commit other than the one you pinned does not count.

Send the author **your fix list**, not the raw findings.

## Rounds and changing the approach

- A round = one return to the author for red checks or accepted BLOCKER/MAJOR findings. Each re-review uses a new reviewer with the same minimal brief plus "previous round's accepted findings: …" so it can confirm they are fixed.
- Escalate per `routing.md` §5 (effort +1 or the next model up).
- After 2 failed rounds on one approach: stop it, record in the spec why it failed, and continue with a different method within your authority (re-scope or split, `debugger`, `architect`, another model, or do it here). Go to the user only for a real decision, missing access, a permission you do not have, or when no alternative within your authority is left; then give the options (accept with known issues, re-scope, abandon).

## Definition of verified

All true:
1. Diff read, in scope.
2. Checks pass on the pinned commit, exit code seen by you.
3. Reviewer `VERDICT: APPROVED` on that commit where review is required (and security-reviewer, if used).
4. Every acceptance criterion maps to evidence.

## Merge and integration (R2/R3)

You merge approved branches in dependency order after the user's yes. Conflicts: trivial → fix and re-run tests; otherwise the owning implementer merges the default branch into its branch and resolves; re-run tests on the new commit, plus a fresh review if logic changed. Conflict work does not count as a round. Then run `integrator` on the merged result; `INTEGRATION: RED` reopens the task.
