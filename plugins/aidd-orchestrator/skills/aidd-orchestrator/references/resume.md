# Resuming open work

Read when this session starts and the ledger has rows in `in_progress`, `in_review` or `verified`, before new work. An earlier session may have stopped anywhere: mid-task, mid-review or mid-merge. The ledger says what that session meant to do; git says what happened. Trust git.

## 1. Read the state

```
git worktree list --porcelain
git branch --list 't-*' 'aidd-merge/*'
git status --porcelain --untracked-files=all
```

If git fails, say so with the error. You may still compare the ledger with what you can read on disk (branch files under `.git/refs/heads/`, `.git/packed-refs`, folders under `.claude/worktrees/`), marking every finding unconfirmed, but change nothing until git works.

## 2. Compare each open row with git

| What you find | What it means | What you do |
|---|---|---|
| Branch and worktree exist | The work is where the ledger says | Continue from the row's status. A commit newer than the last one in the spec's review log needs a new gate run. |
| Branch exists, worktree gone | The worktree was removed or pruned; the commits are safe | Report it. To continue, check the branch out in a check worktree (`review-protocol.md`) or give a writer a new worktree from that branch. |
| Branch gone (worktree gone or not) | The work is lost or was merged | `git branch --merged <default>` and the default branch's log tell which. Merged → set the row to `merged` with the commit. Otherwise report it as lost and redo the task from the spec when it is still wanted. |
| Row is owned by another session (`setup.md` §3) | That session may still be running | Leave the row alone. Take it over only when the user says that session has ended. |

## 3. Find what has no row

- **Branches `t-*` or worktrees under `.claude/worktrees/` with no ledger row**: report them with their last commit. They may hold someone's work.
- **`aidd-merge/T-XXX`**: a merge stopped before its end. If `git merge-base --is-ancestor aidd-merge/T-XXX <default>` succeeds, the merge finished and only the clean-up is left. Otherwise the default branch was not changed: the merge restarts from step 1 of Merge in `review-protocol.md`; the ledger's record of the user's yes for that task stands.
- **`aidd-check-*` worktrees**: check worktrees left by an interrupted gate. They hold nothing of value; remove them.

## 4. Report, clean up, continue

Report once, in one list: each open row with what git shows, and everything without a row. Then clean up what this orchestrator made itself without asking: leftover `aidd-check-*` worktrees, a finished `aidd-merge/T-XXX`, branches and worktrees of rows already `merged`. Ask only before discarding commits that exist nowhere else (a `t-*` branch with no row and unmerged commits) or before touching another session's row. Record what you changed in the ledger, then continue with the open rows.
