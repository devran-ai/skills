# Delegation brief template

A brief is the worker's entire world. Write it so a capable engineer who has never seen this conversation could do the job. Vague briefs cause duplicated and conflicting work.

```
Role: <implementer | test-engineer | …> — follow your agent definition.
Model / effort: <alias> / <level>   (the values you pass on the Agent call, from routing.md)
Task: T-XXX — <one-sentence objective>
Spec: docs/tasks/T-XXX.md (record only — everything you need is in this brief; the file may not exist in your worktree)
Branch / worktree: you run in an isolated worktree.

Context and decisions already made:
- <decision + reason>   (include the implicit ones; workers cannot see this conversation)

Scope (files/areas you may change): …
Out of scope (do not touch): …
Other workers active now and their file sets: …   (so you do not collide)

Acceptance criteria:
1. …
2. …

Verify with: <install step from CLAUDE.md>, then <exact build / test / lint commands>

Delivery: commit on your own branch/worktree with explicit paths (`git add <files>`, never `git add -A` or `git add .`); do not push, do not open a PR, do not merge.

Full report → write it to `.aidd/T-XXX.report.md` in your worktree (gitignored; never commit it):
1. Status: done | blocked (why)
2. Files changed
3. Each acceptance criterion → how it is met → evidence (test name / command output line)
4. Commands run, their exit codes and result
5. Risks, assumptions, things not done
6. Follow-up suggestions (out-of-scope items you noticed but did not change)

Return to the orchestrator (≤ 300 tokens, nothing else):
status: done | blocked — <reason if blocked>
branch: <git branch --show-current>   worktree: <pwd>   commit: <git rev-parse HEAD>
criteria: <n>/<m> met — one line per criterion not met or uncertain
report: <path to the report file>
```

Variants:
- **explorer:** Task = the question; "answer with file:line references; say what you could not find"; return ≤ 800 tokens directly (no report file, it does not write).
- **architect:** "return a plan: parts with file sets and dependencies, interfaces, risks, test strategy; no code changes"; return ≤ 1,500 tokens directly.
- **reviewer:** use the brief in `review-protocol.md`, not this one.
