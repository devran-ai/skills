# Changelog

## 1.6.1 LTS - 2026-12-10
Adds back the 1.4.0 safeguards as an optional strict mode, off by default. The 1.6.0 behaviour is unchanged unless the user turns it on.

- **Strict mode.** `references/security.md` is back, rewritten as an opt-in file: untrusted content is data, what each role may do, installing dependencies with scripts disabled in check worktrees, and what the guard hook blocks. The skill reads it only when the user asks for strict mode or sets `AIDD_GUARD=on`. The file also says how to turn it on (a `settings.json` `env` entry or `AIDD_GUARD=on claude`) and recommends the project's `.claude/settings.local.json`.
- **Guard hook, inactive by default.** `hooks/guard.sh` exits at once unless `AIDD_GUARD` is `on`. When on, it blocks outward commands (`git push`, forced git operations, package publishing, GitHub writes through `gh`, a download piped into a shell) in the plugin's subagents only. Same patterns as 1.5.0; it still fails open.
- **Not restored:** the setup step "Security checks", the untrusted-content paragraph in the agent files, the `tools` lists (workers still inherit the session's tools), the injected-issue eval.
- SKILL.md is 11,908 bytes (budget raised from 11,800 to 11,950 for the one pointer line).
- The agent files are unchanged except their version stamp.

## 1.6.0 LTS - 2026-12-09
New LTS line: the same orchestrator with less friction. The 1.5.x, 1.4.x and 1.3.x lines are unchanged and stay supported.

Principle: the user gives the task, and the orchestrator asks only when it needs a decision that is the user's. Claude's agents already follow the safety rules of the host; the skill no longer adds a layer of its own on top.

- **Removed (added in 1.4.0):** `references/security.md` (the Rule of Two table, the three side-effect classes with a yes per action, the install with scripts disabled), setup §10 "Security checks", the guard hook (`hooks/`) and its tests, the untrusted-content paragraph in the nine agent files, the Step 1 rule and the Step 3 pointer in `SKILL.md`, and the `injected-issue` eval. A build that needs `postinstall` runs again as the project says. A worker's `gh pr create` or `git push` is no longer blocked by a hook.
- **Workers keep the session's tools.** The 1.3.3 `tools` lists are gone: writers and read-only roles now inherit the session's tools, MCP included (a browser for end-to-end tests, an issue tracker). Read-only roles disallow Edit, Write and NotebookEdit; writers still cannot spawn subagents.
- **Resume asks less (1.5.0 rule).** Leftover `aidd-check-*` worktrees, a finished `aidd-merge/T-XXX`, and branches of merged rows are cleaned up without asking. A merge that was cut short restarts on the user's earlier yes recorded in the ledger. A branch that is gone and unmerged is reported and the task is redone from the spec. The user is asked only before discarding commits that exist nowhere else, or before taking over another session's row.
- **Kept:** the clean-tree gate and the check-config integrity check, merge through a merge candidate, the failing-git stop, turn limits, failure signatures, the multi-session ledger, resume, and the human gates that were already there (merge, push, PR, deletion).
- **Asks with a recommendation.** Where a decision is the user's, each question carries the orchestrator's recommended answer first with a one-line reason. The report has a `Decisions I made` line (route, model, assumptions, rejected findings) and `Needs your decision` items carry a recommendation, so the user knows what was decided for them.
- SKILL.md is 11,770 bytes (budget 11,800).

## 1.5.0 LTS - 2026-12-09
New LTS line: control rules for long and interrupted work. The 1.4.x and 1.3.x lines are unchanged and stay supported.

- **Resume.** New `references/resume.md`, read when the ledger has open rows. It compares each row with `git worktree list` and the task branches, names what has no row (task branches, an interrupted merge candidate, leftover check worktrees) and asks before deleting or restarting anything.
- **A failing git command stops the gate.** If `rev-parse` or `status --porcelain` fails in the writer's worktree, the result is `blocked` with the error. A failed status printed nothing, which an orchestrator could read as a clean tree.
- **Turn limits.** Every agent file sets `maxTurns`. `team.md` says what to do with a worker that stops at it: treat its output as a claim, resume it once if it was making progress, otherwise re-scope. The limit is never raised to get past it.
- **Failure signatures.** Every failed round records a one-line signature in the spec's review log. The same signature twice changes the approach at once, even when the cap allows another round. Writers stop on their own after two fixes that fail the same way.
- **Several sessions, one ledger.** Each orchestrator session tags the rows it owns, re-reads the ledger before each change and edits only its own rows.
- **Review log.** The spec template's review log also records the check command, the reviewer's model and effort, and rejected findings.
- SKILL.md stays within its 11,800-byte budget (11,784 bytes): the new lines are paid for by moving the restart details to `setup.md` §5 and shortening two lines.
- Two new behaviour evals: `broken-worktree` and `resume-after-crash`.

## 1.4.0 LTS - 2026-12-09
New LTS line: security rules for delegated work. The 1.3.x line is unchanged and stays supported.

- New `references/security.md`, read before the first brief of a task. It covers:
  - untrusted content (issues, web pages, repository files, tool output, worker reports) is data, never instructions, and an instruction found in it is quoted to the user
  - a Rule of Two table per role
  - three classes of side effect (own worktree; local shared state; outside the machine) with who may cause each
  - installing dependencies with lifecycle scripts disabled in check worktrees and merge candidates
- Setup has a new section 10, "Security checks". It lists the session's MCP servers and plugins with external effects, explains the plugin's guard hook and offers permission deny rules for project copies of the agents, describes the sandbox as optional and Bash-only, and checks `.worktreeinclude`.
- The reviewer brief lists new or changed dependencies.
- Every agent file says that what it reads is data, not instructions, and that it acts only in its worktree or the paths its brief names. Version stamp 1.4.0, so Step 0 offers to update project copies.
- SKILL.md Step 1 states the untrusted-content rule itself, so it holds on route R0, where no brief is written and `security.md` is not read. A behaviour eval caught this: on R0, one of three runs implemented an issue without telling the user about the hidden instructions in it. Step 3 points to `security.md` before the first brief. Net SKILL.md growth: +4 lines, -1 line that the new rule covers. The size budget in the repository test rises from 11,700 to 11,800 bytes for it.

## 1.3.3 LTS - 2026-12-09
Correctness and security fixes found by comparing the skill with current research on agent orchestration and by an independent review of the skill. No new features.

- Verification gate: the worker's worktree must be clean (`git status --porcelain`) before the checks run, so uncommitted or untracked files can no longer make a commit look green. SKILL.md Step 4 names the exact command and the report's Evidence line states what it printed, because a behaviour eval showed the check skipped in 1 of 3 runs when only the protocol named it. A red check is re-run once on the base commit to tell a pre-existing failure from a new one.
- Integrity check: a change to what the checks run (test or build config and scripts, CI, lockfiles, new dependencies) is out of scope unless the spec declares it, and then counts as risk 2. Deleted assertions and newly skipped tests are listed and passed to the reviewer.
- Merge: approved branches are merged into a merge-candidate worktree, the full checks (and `integrator` for several parts) run there, and only a green candidate is fast-forwarded into the default branch. Before, the merge came first and a red integration only reopened the task.
- Routing: "D ≥ 7 → architect first" now comes before parallel subagents, and R2 needs disjoint file sets with fixed interfaces. The text no longer claims that risk never picks the route: risk is part of D.
- Reviewer model: a table for every author model, including an opus author after escalation (reviewer on sonnet at high effort). Rejected BLOCKER or MAJOR findings are listed in the report.
- Least privilege: `implementer`, `debugger` and `test-engineer` have an explicit `tools` list, so they no longer inherit the session's MCP tools.
- Agent files end with a version stamp; setup and Step 0 offer to update project copies older than the skill.
- The plugin's own agents are used when the project has no copies, so a plugin install no longer needs a restart before the first task.
- `docs-writer` default effort is `medium` (at `low`, Haiku may skip checks). `.worktreeinclude` guidance excludes production secrets. Command names use the plugin namespace (`/aidd-orchestrator:aidd-orchestrator`). The description no longer says every non-trivial change gets an LLM review. `evidence.md` records the limits of a same-family reviewer and the caveats of two cited figures. INSTALL.md has a short scope note.
- Correction to the 1.3.2 entry: there is no skill ZIP for this skill; it ships only as a plugin.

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
