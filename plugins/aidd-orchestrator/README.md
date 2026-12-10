# aidd-orchestrator

Claude Code plugin that ships the `aidd-orchestrator` skill (version 1.6.1), together with its nine subagents and an optional guard hook that is off by default.

The skill turns a session into an AI-driven-development orchestrator for one directory: it clarifies each task, writes acceptance criteria, scores difficulty and risk, takes the cheapest route that can do the work, and gates delegated changes on re-run tests plus an independent review.

Claude Code only: the skill depends on subagents, git worktrees and shell access. It is not for claude.ai or the Claude API.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install aidd-orchestrator@devran`. The catalog becomes installable with the first promoted release; until then nothing is released.

## Use
Start with `/aidd-orchestrator:aidd-orchestrator setup` in the project directory, then give tasks with `/aidd-orchestrator:aidd-orchestrator <task>`. The skill runs only when you invoke it. See `skills/aidd-orchestrator/INSTALL.md` and `skills/aidd-orchestrator/SKILL.md` for details.

## Agents
The plugin ships the nine subagents of the skill (`architect`, `debugger`, `docs-writer`, `explorer`, `implementer`, `integrator`, `reviewer`, `security-reviewer`, `test-engineer`) in `agents/`. Claude Code names plugin agents `<plugin>:<name>`, so they are available as `aidd-orchestrator:<name>`, for example `aidd-orchestrator:reviewer`; you can invoke one explicitly with `@agent-aidd-orchestrator:reviewer`.

The skill's setup step copies the same agent files (byte for byte identical to the plugin's) into the project's `.claude/agents/`, where they have plain names such as `reviewer`. It does this only after you approve it and never overwrites an existing file. Which to use:

- **For orchestrated work in a project, project copies are preferred when you adapt the agents.** When `.claude/agents/` holds the roster, the orchestrator calls the roles by their plain names. The copies can be adapted to the project and are versioned with it. Setup also removes `isolation: worktree` from the writer agents when the project has no git. Without project copies, or before the restart that loads new ones, the orchestrator uses the plugin's scoped agents. Each agent file ends with a version stamp, and setup offers to update project copies older than the plugin.
- **To use one agent on its own without changing a project, use the plugin's scoped agents.**

Claude Code documents project agents (`.claude/agents/`) as higher priority than plugin agents when two agents share a name. Whether that ranking applies between `reviewer` and `aidd-orchestrator:reviewer` is not yet verified for this repository.

Maintenance window (best effort): LTS line skill 1.6.x, 12 months from 2026-12-09; plugin 1.3.x. The earlier lines stay supported until their own windows end: 1.5.x (plugin 1.2.x) and 1.4.x (plugin 1.1.x) until 2027-12-09, 1.3.x (plugin 1.0.x) until 2027-11-19. Patch releases carry fixes only.

## Strict mode (off by default)
The plugin ships a guard hook and a set of stricter rules, and both stay inactive until you turn them on. Out of the box the orchestrator asks you only for decisions that are yours, and nothing blocks its workers.

To turn it on, set `AIDD_GUARD` to `on`: in `~/.claude/settings.json` under `"env"` for every session, in a project's `.claude/settings.local.json` for that project only, or for one session with `AIDD_GUARD=on claude`. Restart the session after changing it. Remove the line to turn it off.

When it is on:
- `hooks/guard.sh` (registered in `hooks/hooks.json` as a `PreToolUse` hook on Bash) blocks commands that reach outside the machine, but only in this plugin's subagents (`aidd-orchestrator:<role>`): `git push`, forced git operations, package publishing, GitHub writes through `gh`, and a download piped into a shell. Your own session, project copies of the agents and other plugins are never blocked.
- The orchestrator reads `references/security.md` first: untrusted text (issues, web pages, logs) is data, workers get no effects outside their worktree, and dependencies are installed with scripts disabled in check worktrees.

It matches command patterns, so it is a backstop, not a sandbox. It is POSIX `sh` with `grep` and `sed` (Git Bash on Windows). If it cannot run, the call goes through on purpose. When it is off, the hook exits at once and does nothing.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). Not affiliated with, endorsed by or sponsored by Anthropic, PBC. Claude and Claude Code are trademarks of Anthropic, PBC. The names are used only to describe compatibility.
