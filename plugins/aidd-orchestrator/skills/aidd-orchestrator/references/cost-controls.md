# Token and cost controls

Spend scales with how often this conversation is re-sent and how large it is, plus each worker's own context. The largest term is usually this orchestrator conversation: every request re-sends it. These controls keep quality while cutting the waste.

## Structural (built into the workflow)

| Control | Rule |
|---|---|
| Cheapest route | Score first (`routing.md`); R0 when D ≤ 3 and `reads` = n; side sessions only on R3 conditions. |
| Model and effort at dispatch | Passed on every Agent call from the table in `routing.md`; defaults in each agent file. No `xhigh`, `max` or `fable` unless the user asks. |
| Limits | `spawns=<used>/<cap>` in the ledger; ≤ 3 writers at once; ≤ 1 side session per task, ≤ 2 open. |
| Short returns | Writers return ≤ 300 tokens and write the full report to `.aidd/T-XXX.report.md`; you open it only when needed. |
| Logs to files | Checks run with output to a log and the exit code kept; you read the tail. |
| Tests before review | Red code never reaches an LLM reviewer. |
| Right-sized review | One reviewer on a model different from the author, `medium` effort; `high` only when risk = 2. A separate security-reviewer only for a concrete specialist need. No LLM review for R0 with D ≤ 3 and risk < 2. |
| Escalation on evidence | Effort +1 or the next model up only after a failure signal; only the failed part is re-run. |
| Reuse context | Follow-ups go to the worker that already has the context. |
| State in files | Ledger and specs hold state, so a fresh session resumes cheaply. |

## Context hygiene

- Read a reference file only at the step that needs it, never all at once.
- `CLAUDE.md` ≤ 200 lines; only what cannot be inferred from code.
- One ledger update per state change; no polling; few session-management calls.
- Keep this session's model and effort unchanged within a task: a change can invalidate the prompt cache, and the next request then pays for the whole context again.
- Long idle gaps also expire the prompt cache; another reason to keep this conversation lean.
- After 3 closed tasks or ~40 of your own turns, suggest a fresh session; `/aidd-orchestrator:aidd-orchestrator` resumes from the ledger. `/clear` (or a new session) between unrelated work; `/compact <focus>` keeps decisions, open issues and active workers.

## Monitoring

- `/usage` shows usage by skill and by subagent type (on Pro, Max, Team and Enterprise plans); check it after the first few tasks and change the model or effort of a role that costs a lot without catching problems.
- `/tasks` shows the model and effort each subagent actually ran with; if `CLAUDE_CODE_EFFORT_LEVEL` or `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` is set, it overrides what the orchestrator passes.
- Scripted or CI runs: `claude -p --max-turns N --max-budget-usd X --output-format json` and read `total_cost_usd`.

## Avoid

- Side sessions for parts a subagent can do: each pays a full session start before any work.
- The agent-teams feature for routine work: it is off by default and costs grow roughly with team size.
- `MAX_THINKING_TOKENS` on current models — they ignore it; use `effort` instead.
- Many subagents for simple lookups; a subagent for work that fits in a few edits here.
- Role-play prompts ("you are the CEO") — titles add tokens; measured gains come from verification, not personas.
