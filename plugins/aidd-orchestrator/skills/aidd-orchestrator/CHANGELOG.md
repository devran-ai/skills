# Changelog

## 1.3.2 LTS - 2026-11-20
- NOTICE.txt: non-affiliation statement and trademark attribution, so the standalone skill ZIP carries them too. No behaviour change.
- Attribution: `NOTICE.txt` names Devran as maintainer. No behaviour change.
- `metadata.reviewed` is now 2026-11-20. No behaviour change.
- INSTALL.md rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload where offered); the instructions for the earlier private installer packages are removed, and a short upgrade note points to `docs/migration.md`. The unsupported claim about the 1.2.x line is removed.

## 1.3.1 LTS - 2026-11-19
- Documentation: the 1.3.x support window now states its start date (12 months from 2026-11-19) instead of "from its release date". No behaviour change.

## 1.3.0 LTS - 2026-11-19
New LTS line focused on token use and session count. The 1.2.x line is unchanged and stays supported.

- Difficulty first: every task is scored (spec clarity, coupling, novelty, risk) before any hand-over, and one ledger line records the score, route, workers with their model and effort, and the number of spawns used.
- Cheapest route that can do the work, by fixed precedence: this session (R0), one subagent (R1), parallel subagents (R2), or a side session (R3) only when the user asks or a part must run unattended for long and end in its own branch. Size no longer decides the route; S/M/L remain report labels.
- Model and effort are passed on every subagent call (Claude Code 2.1.292+), from one table in the new `references/routing.md`; agent files keep the same values as defaults. Reviewer default effort lowered to `medium` (`high` for risk-2 changes), architect to `medium`.
- Hard limits counted in the ledger: one writer and one reviewer per R1 round, at most 3 writers at once, at most 1 side session per task and 2 open.
- Risk adds review instead of changing the route: one independent reviewer that also checks security scenarios for risk-2 changes, now including small R0 changes; a separate security-reviewer only for a concrete specialist need.
- Escalation only on evidence (red tests, valid BLOCKER/MAJOR, blocked): more effort when the worker did not try hard enough, a larger model when it did not know enough. After 2 failed rounds the orchestrator changes the approach within its authority and goes to the user only for a real decision, access or permission block.
- Verification is pinned to the reviewed commit: checks run with output to a log and the exit code kept, so a `tail` can no longer hide a failure; the reviewer reads the real diff of that commit.
- Smaller returns: writers put the full report in `.aidd/T-XXX.report.md` (gitignored) and return at most ~300 tokens; reviewers return at most ~800.
- Leaner orchestrator context: reference files are read only at the step that needs it; writer mechanics moved from `SKILL.md` to `references/team.md`; fresh-session suggestion after 3 closed tasks or ~40 turns.
- Evidence re-read on 2026-11-19 and marked as published by Anthropic or inferred.

## 1.2.0 LTS - 2026-11-17
First LTS release.

- Worktree base: Claude Code branches new worktrees from the remote default branch by default, so local merges were invisible to the next worker. Setup now proposes `worktree.baseRef: "head"`, and the routing rules say when local work must be pushed first.
- Writer agents (implementer, test-engineer, debugger, docs-writer) carry `isolation: worktree` in their frontmatter; docs-writer gets Bash so it can commit in its worktree. Without git, setup removes the line.
- Review rule made consistent ("every M/L change" in the description): S tasks get no LLM review; when the orchestrator authored an M change, the reviewer runs on another model alias.
- Host-neutral wording for parallel sessions (moved to `team.md`); CLI `claude --worktree` and background sessions named; branch names come from the worker's report.
- Removed stale advice: reloading agents with `/agents`, and `--bare` for scripted runs (it skips skills and subagents).
- `/usage` breakdown qualified by plan; effort is ignored by models without effort support.
- Research citations pinned to versions; unverifiable figures removed.
- Frontmatter: `license`, `compatibility` (Claude Code only) and `metadata` (version, LTS, reviewed). INSTALL covers Windows, update and removal.

## 1.1.0 - 2026-11-13
Changes from end-to-end tests on a sample project: setup, an M task, an L task with parallel worktree sessions, and merge-conflict handling.

- Setup adds `.claude/worktrees/` to `.gitignore`, so subagent worktrees no longer show up as untracked files.
- New rule for starting worker sessions: a new session can look empty or `failed` for a while, so the orchestrator calls it "started" until its worktree, branch or report appears. It falls back to a subagent only after a real start failure, and stops the session first. One part never gets two writers; if duplicates happen anyway, one is kept and the other stopped.
- Package now contains `CHANGELOG.md`, `INSTALL.md`, `LICENSE.txt` and `NOTICE.txt`.

## 1.0.0 - 2026-11-13
First release.

- `/aidd-orchestrator` turns a Claude Code session into an orchestrator for one directory. `setup` bootstraps git, `CLAUDE.md`, a task ledger, task specs and a 9-agent roster.
- Intake: clarifies the goal, challenges the first proposal, researches when it changes the answer, and writes testable acceptance criteria.
- Size-based routing: small tasks are done in the session itself, medium tasks by an implementer subagent in a worktree, and large tasks as parallel parts, at most 3–4 active at once.
- Verification gate: the orchestrator re-runs the tests itself, then a fresh reviewer on a different model checks the work. At most 2 return rounds; security review when relevant; the integrator runs after an L merge.
- Human gates for merge, push, PR, deletion and archiving. Cost controls: a model and effort level per role, condensed reports, and state kept in files.
- Design rules backed by Anthropic guidance and published research (`references/evidence.md`).
