# Verification and review protocol

Read at Step 4.

## Order

1. **Pin the revision and check the tree is clean.** `SHA=$(git -C <worktree> rev-parse HEAD)`, then `git -C <worktree> status --porcelain --untracked-files=all` must print nothing. Uncommitted or untracked files would let the checks pass on something that is not the commit: anything listed goes back to the author to commit or remove (not a round). Every check and the review refer to `SHA`. A new commit by anyone means a new run. If either git command fails (non-zero exit, or git cannot run at all), the gate stops there: no output from a failed command is not a clean tree. Report `blocked` with the error, and continue only once git works on that worktree.
2. **Execution first — by you, on that commit.** Run build, lint, typecheck and tests in the worker's worktree with output to a log and the exit code kept:
   ```
   cd <worktree> && mkdir -p .aidd && ( <command> ) > .aidd/check-<sha8>.log 2>&1; echo "exit=$?"; tail -n 40 .aidd/check-<sha8>.log
   ```
   The exit code decides: non-zero is red even when the tail looks clean (the failure may be above the tail; read the log there, for example with `grep -n -i -E "fail|error" … | head`). Never pipe the command itself into `tail`, `head` or `grep`: that replaces its exit code. Never accept the author's claimed output alone. No LLM review on red code.
   - **Red → is it new?** Once per task, run the failing command on the base commit in a check worktree (below). Failing there too → pre-existing: note it in the spec and the report and judge the change on the remaining checks. Passing there → the change broke it: the failure summary goes back to the author, and this counts as a round.
3. **Scope and integrity check.** `git -C <worktree> diff <default>...$SHA --stat`, compared with the declared file set. Read hunks only for files outside scope or where a failure points. Out of scope → back to the author. Then two checks on the diff that decide whether the check run can be trusted:
   - **Check-defining files.** A change to anything that defines what the checks do — test runner or coverage config, the build/test scripts the "Verify with" commands call (for example `package.json` scripts, `Makefile`, `tox.ini`, `pyproject.toml` tool sections), CI workflows, lockfiles or a new dependency, `.worktreeinclude`, `CLAUDE.md` commands, `.claude/` settings or hooks — is out of scope unless the spec declared it. When declared, the task counts as risk 2 for review and the reviewer brief lists those files.
   - **Weakened tests.** List deleted or rewritten assertions and newly skipped tests in the diff:
     ```
     git -C <worktree> diff -U0 <default>...$SHA | grep -n -E '^-.*\b(assert|expect|should|verify)|^\+.*(\.skip\(|\bxit\(|\bxdescribe\(|@pytest\.mark\.(skip|xfail)|@Disabled|@Ignore|t\.Skip\()' | head -n 40
     ```
     Every hit is either explained by the criteria (a behaviour that was meant to change) or goes back to the author. Pass the list to the reviewer either way.
4. **Independent review**, when required (Step 4 of SKILL.md): start a **new** `reviewer` each round, with the model and effort from `routing.md` §3. Risk 2: effort `high`, and the brief adds the security check line below. A separate `security-reviewer` only for a concrete specialist need, in parallel with the reviewer.

No test suite, or docs/config-only change: use the substitute evidence named at intake (build, lint, a repro command, rendered output), record its exit code, and mark the result `partial — no automated tests` unless `test-engineer` added tests.

## Check worktrees

A check worktree is a throwaway checkout of one commit, holding only tracked files, so leftovers in a worker's worktree cannot change the result:

```
git worktree add --detach .claude/worktrees/aidd-check-<sha8> <sha>
```

Copy into it the files that `.worktreeinclude` lists (from the main checkout, only if they exist), run the install step from `CLAUDE.md` with lifecycle scripts disabled where the package manager allows it (`security.md`), then the checks as in Order step 2. Remove it afterwards with `git worktree remove --force .claude/worktrees/aidd-check-<sha8>`. Without git there are no check worktrees: say that the run was in place.

## Reviewer brief

Give only this. Never include the author's report, reasoning, or your opinion of the change.

```
Review T-XXX at commit <sha>.
Acceptance criteria: <paste them from the spec in the main checkout, never from the worker's worktree>
Change: branch <refs/heads/…>, worktree <path>. Review the real diff yourself: `git -C <path> diff <default>...<sha>`; read the changed files where needed.
Orchestrator's check run on <sha>: <command> → exit <code>, <pass/fail summary>
Check-defining files changed: <list, or "none">; new or changed dependencies: <packages, or "none">
Assertions removed or tests skipped: <list from the integrity check, or "none">
Run additional tests only inside the worktree path above, never in the main checkout; keep their exit codes.
[Risk 2 only] Also check the security scenarios for this change: authentication and authorization, secrets, input validation at trust boundaries, injection, data exposure, and permissions.
Your job is to find what is wrong or missing, not to agree.
Return only: the commit you reviewed, BLOCKER and MAJOR findings in the format of your agent definition, MINORs as one short line each, and the verdict line (≤ 800 tokens).
```

No git: give the reviewer the list of changed files and your check run instead of a branch/diff; it reviews in place without running anything that writes.

## Judging findings (you are the arbiter)

- **Valid and in scope, BLOCKER or MAJOR** → fix list.
- **Valid MINOR** → collect for the user; never start a round for MINORs alone.
- **Invalid** (no concrete failure scenario, out of scope, taste) → reject; note the finding and the reason in the spec's review log. Every rejected BLOCKER or MAJOR is also listed in the report to the user, so the user can overrule you.
- A review of a commit other than the one you pinned does not count.

Send the author **your fix list**, not the raw findings.

## Rounds and changing the approach

- A round = one return to the author for red checks or accepted BLOCKER/MAJOR findings. Each re-review uses a new reviewer with the same minimal brief plus "previous round's accepted findings: …" so it can confirm they are fixed.
- Every failed round gets a one-line **failure signature** in the spec's review log: the failing check with its first error line, or the title of the accepted finding. The same signature in two rounds means the approach is not converging: change it now (`routing.md` §5), even when the cap would allow another round. A new signature means progress, and the 2-round limit still applies.
- Escalation and the change of approach after 2 failed rounds follow `routing.md` §5.

## Definition of verified

All true:
1. Diff read, in scope, integrity check done (check-defining files and weakened tests explained).
2. Tree clean and checks pass on the pinned commit, exit code seen by you.
3. Reviewer `VERDICT: APPROVED` on that commit where review is required (and security-reviewer, if used).
4. Every acceptance criterion maps to evidence.

## Merge (all routes, after the user's yes)

The default branch only ever receives a result that passed the checks after merging, because it may have moved since the reviewed commit.

1. Make a merge candidate in its own worktree, from the default branch: `git worktree add -b aidd-merge/T-XXX .claude/worktrees/aidd-merge-T-XXX <default>`.
2. In it, merge the approved branches in dependency order (`git -C <candidate> merge --no-ff <branch>`). Conflicts: trivial (lockfile, imports) → fix in the candidate; otherwise abort, have the owning implementer merge the default branch into its branch and resolve, then check and, if logic changed, review its new commit before you start again. Conflict work does not count as a round.
3. Treat the candidate as a check worktree: copy the `.worktreeinclude` files, run the install step and the full checks there, exit code kept. R2/R3 with several parts: run `integrator` on the candidate.
4. Green (and `INTEGRATION: GREEN` where run) → with the main checkout on the default branch, `git merge --ff-only aidd-merge/T-XXX`. Then remove the candidate worktree and the `aidd-merge/T-XXX` branch: both were created by you in step 1, for this merge only.
5. Red, or `INTEGRATION: RED` → the default branch is untouched. Keep the candidate for diagnosis, reopen the task with the failure, and tell the user.

Without git there is nothing to merge: the change is already in place, and the final check run in step 2 of Order is the evidence.
