# aidd-orchestrator 1.3.2 LTS

This file describes the earlier private installer packages; for this repository's marketplace and release ZIPs see the repository README at https://github.com/devran-ai/skills.

Turns one Claude Code session into the orchestrator for one directory. It clarifies each task, writes acceptance criteria, scores difficulty and risk, and takes the cheapest route that can do the work (the session itself, one subagent, parallel subagents, or a side session only when needed), with model and effort chosen before hand-over. Delegated and non-trivial changes are gated on tests plus an independent review. It never merges, pushes or deletes without your yes.

## Requirements
- **Claude Code** (terminal, the Code tab in Claude Desktop, or an IDE). The skill depends on subagents, git worktrees and shell access. It is not designed for claude.ai chat.
- A git repository is strongly recommended. Without git, writer workers run one at a time.
- Claude Code 2.1.292 or later, so the orchestrator can set model and effort per subagent call. On older versions the defaults in the agent files apply.
- Side sessions, when needed, use the host's session tool where one exists (for example the Code tab in Claude Desktop) or `claude --worktree`.

## Install
This is a Claude Code skill. Do not upload it to claude.ai: claude.ai rejects its Claude Code-only settings.

- **All projects, macOS or Linux:** `unzip aidd-orchestrator-v1.3.2-lts.zip -d ~/.claude/skills/`
- **All projects, Windows (PowerShell):** `Expand-Archive aidd-orchestrator-v1.3.2-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`
- **One project:** extract into the project's `.claude/skills/` folder instead.
- Each command creates the `aidd-orchestrator/` folder. Start a new session afterwards.
- **Update:** remove the old `aidd-orchestrator/` folder, then extract the new zip. Use one location, not both: two copies drift apart.
- **Remove:** delete the `aidd-orchestrator/` folder. Files the skill created in a project (`docs/tasks/`, `.claude/agents/`) stay until you delete them.

## Use
1. In the project directory, run `/aidd-orchestrator setup`. Approve the items it proposes: git, `CLAUDE.md`, `docs/tasks/LEDGER.md`, `.claude/agents/` and, with a git remote, `worktree.baseRef: "head"` in `.claude/settings.json` (so new worktrees include your local merges).
2. If `.claude/agents/` was created, restart the session, as the skill will ask you to. New agents load only after a restart.
3. Give tasks with `/aidd-orchestrator <task>`. The ledger keeps state, so a new session picks up where the last one stopped.

The skill only runs when you invoke it (`disable-model-invocation: true`).

## Cost
Multi-agent work uses several times the tokens of a single session, and each side session pays a full session start before any work. The skill keeps this down: small work stays in the session, side sessions are opened only when needed (at most one per task), at most 3 writers run at once, and each worker gets the cheapest model and effort that fit the task. Check `/usage` after the first few tasks.

## Support
LTS line 1.3.x, supported for 12 months from 2026-11-19. The 1.2.x line stays supported for 12 months from 2026-11-17. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt. Results on your projects depend on your test suite.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`, mark the files you changed with a prominent notice, keep the copyright, licence and attribution notices, and include the attribution notices of `NOTICE.txt` in readable form. No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).
