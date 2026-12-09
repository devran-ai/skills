# Specialist roster and writer mechanics

Read before the first writer of an R1–R3 task. Ten roles: you (the orchestrator) plus nine subagents defined in `assets/agents/`. The roster is a menu: a typical R1 task uses 2 (implementer, reviewer); an R2 task rarely more than 4 at a time.

| Role | Invoke when | Default model / effort (frontmatter) | Writes files? |
|---|---|---|---|
| **orchestrator** (this session) | Always; does R0 work itself | session model | Specs, ledger, R0 edits |
| `explorer` | Facts about the codebase or docs before a decision | haiku / low | No |
| `architect` | D ≥ 7, or a design that is not obvious | opus / medium | No — returns a plan |
| `implementer` | R1/R2 implementation | sonnet / medium | Yes, within its file set |
| `test-engineer` | Tests missing or weak; criteria need tests first | sonnet / medium | Yes, tests only |
| `debugger` | A failure whose cause is unknown | sonnet / high | Yes, minimal fix |
| `reviewer` | Every delegated writer change, and any risk-2 change (R0 included) | opus / medium | No |
| `security-reviewer` | Only a concrete specialist need (crypto, authentication protocol, sandboxing) | opus / high | No |
| `docs-writer` | Public behavior, API or setup changed | haiku / medium | Yes, docs only |
| `integrator` | After merging the parts of an R2/R3 task | sonnet / medium | No — runs the full suite and reports |

The values you pass on the Agent call (table in `routing.md`) override these defaults.

Why these choices:
- The reviewer runs on a **different model** from the author, because judges favor their own outputs.
- Read-only roles have no Edit/Write tools and are told not to modify files. They still have Bash (to run tests), so this is a strong default, not a hard guarantee. The plugin's guard hook blocks outward commands in every plugin agent (`security.md`).
- Writer roles have an explicit `tools` list (files and Bash) and `disallowedTools: Agent`: they cannot spawn subagents, and they get no MCP tools from the session (mail, chat, cloud consoles). A project that needs one for a writer (for example a browser for end-to-end tests) adds it to its own copy in `.claude/agents/`.
- Plugin agents (`aidd-orchestrator:<role>`) and project copies carry the same files. Use the project copies when they exist (they may be adapted to the project); otherwise the plugin's, which need no restart.
- Cheap models for gathering and docs; the strongest model only where judgment decides quality.

## Turn limits

Every agent file sets `maxTurns` (writers 40–80, readers 40). A worker that reaches it stops, and its output comes back marked partial. Treat that like a `blocked` report, not like a result:
- Read its report file and look at its worktree (`git -C <path> log`, `status`). Nothing it claims is verified until the gate has run.
- It was making progress (commits that move criteria forward, a new failure each time) → resume the same worker once with what is left. Resuming is not a new spawn.
- It was not (the same failure, no commits, or a second partial) → re-scope or split the part, or change the approach (`routing.md` §5). Never raise the limit to get past it.

Writers also stop on their own when a check fails the same way after two different fixes, and report `blocked` with both attempts.

## Worktrees and base branch

- With git, writer roles (`implementer`, `test-engineer`, `debugger`, `docs-writer`) carry `isolation: worktree`, so each run gets its own worktree. Without git, setup removes that line, writers run one at a time, R2 becomes sequential R1 parts and R3 is not available.
- Fresh worktrees lack installed dependencies and gitignored files: every "Verify with" line starts with the install step from CLAUDE.md; `.worktreeinclude` lists needed gitignored files such as `.env`.
- New worktrees branch from the remote default branch unless `worktree.baseRef` is `"head"` (proposed by setup). With it, start workers while the main checkout is on the default branch; without it, local work must be pushed (user's yes) before a dependent worker starts. Briefs therefore carry the full criteria and decisions.
- Writer output another writer depends on (for example tests written first) is merged before the next writer starts, from the updated local default branch.
- Worktree names are generated: take each worker's real branch and path from its return (`git branch --show-current`, `pwd`) and record them in the ledger.

## Parallel sessions (R3 only)

Use a side session only on the R3 conditions in `routing.md`. Some hosts (for example the Code tab of Claude Desktop) offer a tool that starts a full session in its own worktree; the CLI offers `claude --worktree <name>` and background sessions (`claude --bg --worktree`). If neither is available, give the user the exact `claude --worktree t-xxx` command with the full brief as its initial prompt, ask that session to write its report to `.aidd/T-XXX.report.md` in its worktree, and ask the user to say "T-XXX done" when it finishes.

A new session can show no messages, or a transient failed state, for a while: call it "started", not "running", until its worktree, branch or report appears. Fall back to a subagent only after a real start error, or when nothing appeared after its first notification, and stop that session first (with the user's OK). If two writers end up on one part anyway, keep one, stop the other, and record which in the ledger. Keep session-management calls to what the task needs: one start, one check when it reports, one archive offer at the end.
