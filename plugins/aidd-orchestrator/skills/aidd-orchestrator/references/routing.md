# Scoring, routing, model and effort

Read at Step 2. Score once per task; re-score only when the scope changes.

## 1. Difficulty rubric

| Dimension | 0 | 1 | 2 |
|---|---|---|---|
| Spec clarity | Exact edit known | Criteria clear, approach open | Ambiguous, design needed |
| Coupling | 1–2 files | Several files, one area | Cross-module, shared contracts |
| Novelty | Routine, existing pattern | Some new logic | Unfamiliar domain, subtle bug, architecture |
| Risk | Docs, config or tests only | Normal code | Auth, secrets, permissions, data loss, migrations, input parsing at trust boundaries, external network calls; changes to what the checks run (test or build config and scripts, CI, lockfiles, new dependencies) |

`D` = sum of the four (0–8). `risk` = the Risk value on its own. Flags:
- `parts` = number of independent parts with disjoint file sets.
- `reads` = y when the work needs more than ~5 files read or produces long logs: doing it here would carry that content in this conversation for every later request.

Score from what you know at intake; when unsure between two values, take the higher one for Novelty and Risk, the lower one for Coupling.

## 2. Routes (first match wins)

Risk is one of the four dimensions of D, so it moves the route like the others. On top of that, risk 2 adds review to whatever route is chosen (Step 4).

1. The user asked for a separate session, or a part must run unattended over many turns (> ~30 tool calls expected) and end in its own branch/PR → **R3** side session for that part.
2. D ≥ 7 → `architect` first; then route its plan again from row 3.
3. `parts` ≥ 2, every part D ≥ 4, and the parts come with disjoint file sets and fixed interfaces (from `architect` or from the user's spec) → **R2** parallel subagents. Parts below D 4 are merged into one task and routed again. Without fixed interfaces, run the parts one after another as R1.
4. D 4–6, or `reads` = y → **R1** one subagent.
5. Otherwise → **R0** this session.

Why R0 is the default for small work: a small task done here and the same task given to a subagent cost about the same, but a subagent adds briefing and checking turns here and a fresh start of its own, and a side session pays a full session start (system prompt, tools, project files) before any work. What decides is how much the work would add to this conversation: that is what `reads` measures.

## 3. Model and effort per worker

Pass both on every Agent call (`model` alias, `effort`). The agent files hold the same values as defaults for older Claude Code versions.

| Worker / situation | Model | Effort |
|---|---|---|
| `explorer`, lookups, log digests | haiku | low (medium for more than ~20 files) |
| Mechanical writing (rename, boilerplate) when not done here | haiku | medium |
| `docs-writer` | haiku | medium (at `low`, Haiku may skip the checks the agent is told to run) |
| `implementer`, `test-engineer`, D 4–5 | sonnet | medium |
| `implementer` D 6, `debugger` | sonnet | high |
| `architect` (D ≥ 7) | opus | medium |
| `reviewer` | a model different from the author's, by the table below | medium; high when risk = 2, and then it also checks the security scenarios |
| `security-reviewer`, only for a concrete specialist need (crypto, an authentication protocol, sandboxing) | opus | high |
| `integrator` | sonnet | medium |

**Reviewer model by author.** "Author" is the model that wrote the commit under review: the worker's model as passed (after any escalation), or this session's model for R0 changes.

| Author | Reviewer |
|---|---|
| haiku or sonnet | opus |
| opus | sonnet at `high` effort (also when risk < 2) |
| unknown | sonnet, unless this session runs on Sonnet: then opus |

All three are Claude models: a different model reduces a judge's preference for its own output, it does not remove the shared blind spots of one model family. That is why execution comes first (`review-protocol.md`), and why a rejected BLOCKER or MAJOR is shown to the user.

- Effort follows the type of work, not a fresh decision per task.
- Never `xhigh`, `max` or `fable` unless the user asks.
- Your own model is named in your system prompt; if you cannot tell, use the "unknown" row.
- `CLAUDE_CODE_EFFORT_LEVEL` and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` override what you pass; if they are set, say so in the report.

## 4. Limits

Keep `spawns=<used>/<cap>` in the ledger line and check it before every Agent call.

| Route | Cap |
|---|---|
| R0 | 0 writers; 1 reviewer when risk = 2 |
| R1 | 1 writer + 1 reviewer per round; cap = 4 (first round and one return round) |
| R2 | ≤ 3 writers at once; cap = parts × 2 + 1 integrator + 2 retries |
| R3 | ≤ 1 side session per task, ≤ 2 open at once; never for a part R1 can do |

Each extra role used (`test-engineer`, `debugger`, `architect`, `docs-writer`, `security-reviewer`, `explorer`) adds 1 to the cap. One approach change after 2 failed rounds adds 2 (a new writer and reviewer). Workers within the cap need no user OK; going over it does.

## 5. Escalation

Only on evidence: red tests, a valid BLOCKER/MAJOR, or a `blocked` report.

- **Did not try hard enough** (skipped a file, did not run tests, stopped early) → same model, effort +1.
- **Did not know enough** (wrong design, subtle bug, unfamiliar domain) → next model up (haiku → sonnet → opus), same effort.
- Re-run only the part that failed.
- After 2 failed rounds on one approach, stop that approach. Write in the spec why it failed and continue with a different method within your authority: re-scope or split, `debugger`, `architect`, another model, or do it here. Go to the user only for a real decision, missing access or a permission you do not have (merge, push, deletion, settings), or when no alternative within your authority is left.
- R0 → R1 when `reads` turns true mid-task or an independent writer is needed. R1 → R3 only with the user's yes.
