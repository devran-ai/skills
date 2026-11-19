# aidd-orchestrator

Claude Code plugin that ships the `aidd-orchestrator` skill (version 1.3.1) unchanged, together with its nine subagents.

The skill turns a session into an AI-driven-development orchestrator for one directory: it clarifies each task, writes acceptance criteria, scores difficulty and risk, takes the cheapest route that can do the work, and gates delegated changes on re-run tests plus an independent review.

Claude Code only: the skill depends on subagents, git worktrees and shell access. It is not for claude.ai or the Claude API.

See `skills/aidd-orchestrator/INSTALL.md` and `skills/aidd-orchestrator/SKILL.md` for usage.
