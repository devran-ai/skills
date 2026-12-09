# Bootstrap a directory

Run these in order. Show the user what is missing first; create only after approval. Never overwrite existing files — propose a diff instead.

## 1. Git

If `git rev-parse --is-inside-work-tree` fails, propose `git init` plus a first commit. Reason to give: parallel writer sessions need separate worktrees, and worktrees need git. Without git, writers run one at a time.

Add `.claude/worktrees/` and `.aidd/` to `.gitignore` and commit that change (with the user's yes): subagent worktrees are created in `.claude/worktrees/`, and `.aidd/` holds worker reports, reviews and check logs, which must never be merged. The entry must be committed so every new worktree has it. Also add both entries to `.git/info/exclude` (shared by all worktrees of the repository, needs no commit), so the ignore holds even before the commit reaches a worker's base branch.

Fresh worktrees contain only tracked files. Propose a `.worktreeinclude` file listing needed gitignored files (e.g. a `.env` with development or test values, local config). Every subagent worktree gets a copy, so never list files with production secrets or live credentials; and make sure CLAUDE.md names the install command, because every verification run in a worktree starts with it.

## 2. CLAUDE.md (≤ 200 lines)

Scan the project, then write only what Claude cannot infer by reading code:

```markdown
# <Project name>
<One-paragraph purpose.>

## Commands
- Install: …
- Build: …
- Test (all / single file): …
- Lint / format / typecheck: …

## Layout
- <dir>/ — <what lives there> (only non-obvious entries)

## Conventions
- <style rules, patterns to reuse, error-handling approach>

## Gotchas
- <misleading code, undocumented decisions, things corrected more than once>

## Workflow
- Tasks are tracked in docs/tasks/LEDGER.md and managed by /aidd-orchestrator:aidd-orchestrator.
```

Rules that must always hold (e.g. "never edit generated files") belong in hooks or permission deny rules, not only in CLAUDE.md — CLAUDE.md is advisory.

## 3. Task ledger — `docs/tasks/LEDGER.md`

```markdown
# Task Ledger

| ID | Title | Size | Route line (D, risk, route, workers, spawns) | Status | Owner (session/subagent) | Branch | Worktree | Spec |
|----|-------|------|----------------------------------------------|--------|--------------------------|--------|----------|------|
```

Status flow: `planned → in_progress → in_review → verified → merged → archived` (or `blocked`, with the reason in the spec).

**Several sessions, one ledger.** Two orchestrator sessions may work in the same directory. Each one picks a short tag when it starts (its start time, for example `s-1412`) and writes it in the Owner column of every row it takes. Re-read `LEDGER.md` from disk right before each change, and change only your own rows, one row per edit; never rewrite the whole file. A row owned by another tag belongs to that session: take it over only after the user says that session has ended. Resuming after a crash is in `resume.md`.

Below the table keep a `## Decisions` list: one line per decision that future tasks must respect (date, decision, reason). This is what a fresh orchestrator session reads to resume.

## 4. Task spec — `docs/tasks/T-XXX.md` (routes R1–R3)

```markdown
# T-XXX <title>
Size: S | M | L    Status: planned
Route: D=… risk=… parts=… reads=… route=R… workers=… spawns=0/…
## Goal
## Context and decisions already made
## Scope
## Out of scope
## Acceptance criteria
1. …
## Verification commands
## Parts (L only) — part, owner, file set, depends on
## Review log — round, commit, check command → exit code, reviewer model/effort → verdict, accepted and rejected findings, failure signature
## Approach changes — what failed, why, what replaced it
```

## 5. Agent roster — `.claude/agents/`

The plugin form of this skill already ships the same nine agent files, which Claude Code lists under scoped names such as `aidd-orchestrator:reviewer`. This step creates unnamespaced copies (`reviewer`) in the project, which the orchestrator's roster check looks for, which you can adapt to the project and which are versioned with it. Create them only after the user approves, as with every item in this file.

Copy every file from `${CLAUDE_SKILL_DIR}/assets/agents/` into the project's `.claude/agents/` without overwriting existing files (bash: `mkdir -p .claude/agents && cp -n "${CLAUDE_SKILL_DIR}"/assets/agents/*.md .claude/agents/`; PowerShell: `Copy-Item` each file only where `Test-Path` is false). If the project has no git, remove the `isolation: worktree` line from the writer agents (implementer, test-engineer, debugger, docs-writer). Then adapt language-specific notes to the project if needed. If a file with the same name exists, show the difference and ask.

**Keeping copies current.** Every agent file ends with a stamp line `<!-- aidd-orchestrator agent <version> -->`. At Step 0, compare the stamp of each project copy with the file in `${CLAUDE_SKILL_DIR}/assets/agents/`. A missing or older stamp means the copy predates fixes in this version (for example the writers' `tools` allowlist): show the user the difference and offer to update; keep the user's own changes on request, and never overwrite without a yes.

**Restart rule:** if `.claude/agents/` did not exist when this session started, the new agents are not registered until the session restarts. Until then the orchestrator uses the plugin's agents (`aidd-orchestrator:<role>`); if they are not available either, stop after setup and tell the user to restart and run `/aidd-orchestrator:aidd-orchestrator` again. If the directory already existed, new files are picked up without a restart.

## 6. Test suite

If there is no automated test suite, say so. Offer either a `test-engineer` task to create a minimal one, or accept that M tasks will be verified by substitute evidence and reported as `partial — no automated tests`.

## 7. Bookkeeping commits

Ask once whether you may commit changes to `docs/tasks/` (ledger and specs) on the default branch without asking each time. Workers see these commits only when worktrees branch from local HEAD (section 8) or after a push. Record the answer in the ledger's Decisions list.

## 8. Worktree base

With git and a remote, propose adding `{"worktree": {"baseRef": "head"}}` to the project's `.claude/settings.json` (merge into an existing file; never overwrite it). Reason: Claude Code's default (`"fresh"`) branches worktrees from the remote default branch, so local merges would be invisible to the next worker. Without a remote, worktrees already start from local HEAD. Record the answer in the ledger's Decisions list.

## 9. Claude Code version

Run `claude --version`. Per-call subagent model and effort need 2.1.292 or later; on older versions the defaults in the agent files apply, the reviewer cannot be raised to `high` per call, and the user should update Claude Code. If `CLAUDE_CODE_EFFORT_LEVEL` or `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` is set, it overrides what the orchestrator passes; say so.

## 10. Security checks

Read `${CLAUDE_SKILL_DIR}/references/security.md` once, then:

- **What this session can reach.** List the MCP servers (`claude mcp list`) and the plugins enabled in this session, and name for the user the ones with external effects (mail, chat, issue trackers, cloud consoles, databases). Writers never get them; the orchestrator has them, and uses one only with the user's yes for that action.
- **Guard hook.** With the plugin installed, its `PreToolUse` hook blocks outward commands (`git push`, forced git operations, package publishing, GitHub writes through `gh`, a download piped into a shell) in the plugin's subagents. It runs through `sh` (Git Bash on Windows). Where `sh` is missing, the hook does not run and nothing is blocked; say so. It only covers agents named `aidd-orchestrator:<role>`. With project copies in `.claude/agents/`, offer instead deny rules in the project's `.claude/settings.json`, for example `"permissions": {"deny": ["Bash(git push *)", "Bash(npm publish *)"]}`. These apply to the whole session, this one included, so the user pushes themselves. Never add them without a yes.
- **Sandbox (optional).** Claude Code's sandbox confines Bash, and only Bash: file edits and MCP tools are outside it. Offer it for projects with untrusted dependencies; do not turn it on yourself.
- **`.worktreeinclude`.** Check that every listed file holds only development or test values (section 1).

## 11. Confirm

Summarize what was created and wait for the first task (or for the restart).
