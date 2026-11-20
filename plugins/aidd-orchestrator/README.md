# aidd-orchestrator

Claude Code plugin that ships the `aidd-orchestrator` skill (version 1.3.2), together with its nine subagents.

The skill turns a session into an AI-driven-development orchestrator for one directory: it clarifies each task, writes acceptance criteria, scores difficulty and risk, takes the cheapest route that can do the work, and gates delegated changes on re-run tests plus an independent review.

Claude Code only: the skill depends on subagents, git worktrees and shell access. It is not for claude.ai or the Claude API.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install aidd-orchestrator@devran`. The catalog becomes installable with the first promoted release; until then nothing is released.

See `skills/aidd-orchestrator/INSTALL.md` and `skills/aidd-orchestrator/SKILL.md` for usage.

Maintenance window (best effort): LTS line skill 1.3.x, 12 months from 2026-11-19; plugin 1.0.1. Patch releases carry fixes only.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). Not affiliated with, endorsed by or sponsored by Anthropic. Claude and Claude Code are trademarks of Anthropic. The names are used only to describe compatibility.
