# Scorecard formats

Use plain status words: PASS, PARTIAL, FAIL, N/A. A domain is PASS at 85% or more of its applicable points, PARTIAL from 50% up to 85%, FAIL below 50%.

Lead with the verdict. Findings are ordered Critical, High, Medium, Low. Never put a secret value in a scorecard.

## Full scan

```markdown
# Production readiness scorecard

Project: {name} · Commit: {short sha or tag} · Date: {date} · Mode: full
Type: {detected type and stack} · Release candidate: {branch, commit or tag}
Applicable points: {n} of 100. Not applicable: {check, reason; check, reason}

## Verdict
{score} / 100 — {Production Ready | Conditional | Not Ready}
{one sentence: the deciding rule first, then any other triggered rule, for example "Security Floor triggered: D5 is 7 of 18. An open Critical finding also applies."}

## Blocker rules
| Rule | Result | Detail |
|---|---|---|
| Zero Domain | OK / TRIGGERED | {domain if triggered} |
| Security Floor (D5 at least 50%) | OK / TRIGGERED | {D5 earned of applicable} |
| Open Critical finding | OK / TRIGGERED | {count} |
| Quality Floor (D4 at least 50%) | OK / CAPPED | {D4 earned of applicable} |

## Domain scores
| Domain | Score | Status | Key finding |
|---|---|---|---|
| D1 Task Completeness | x / 8 | PASS | … |
| … | | | |
| Total | x / n → score | | |

## Findings
### Critical
1. {Dx check} — {what is wrong}. Evidence: {path:line or command result}. Fix: {specific action}.
### High
### Medium
### Low

## Remediation order
1. {the fix that removes a triggered blocker, with the exact file or command}
2. {next fix, ordered by how much it moves the verdict}

## Not verified
{checks scored 0 only because they could not be verified, and what would settle each}

## Decision
{Go / No-Go is yours. For Ready or Conditional: the open items to accept or fix. For Not Ready: the question is whether to fix first or to proceed anyway and accept the named blockers.}
```

## Partial scan (`quick`, `domain`)

```markdown
# Production readiness, partial scan

Project: {name} · Commit: {sha} · Date: {date} · Mode: {quick | domain <name>}
Indicative only: no Go/No-Go verdict from this scan.

| Domain | Score | Percent | Status | Key finding |
|---|---|---|---|---|

Blocker rules checkable from these domains: {Zero Domain, Open Critical, and Security Floor (needs D5) or Quality Floor (needs D4) where those domains were scanned: result of each}
Findings: {as in the full scan}
Next: run a full scan before a release decision.
```

## Rescan

```markdown
# Production readiness, rescan

Previous: {date, commit, score, verdict} · Current: {date, commit, score, verdict}

## Regressions
{domain or check, previous → current, why}

## Resolved
{findings from the previous scorecard that are now closed, with the evidence}

## Score change
| Domain | Previous | Current | Change |
|---|---|---|---|
| Total | … | … | … |

Verdict: {previous} → {current}
```
Then the full scorecard for the current scan.

## Saving
Offer once. If the requester agrees, write the scorecard where they say; suggest `docs/readiness/scorecard-{date}.md`. It is the only file the skill itself creates in the project, and only with that consent. The project's own build, test and coverage commands write their usual output folders.
