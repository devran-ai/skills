# Scoring

## Domains and weights

| Code | Domain | Points | Aliases for `domain <name>` |
|---|---|---|---|
| D1 | Task Completeness | 8 | tasks, roadmap, backlog, milestones, completion |
| D2 | User Journey Validation | 10 | journeys, ux, flows, usability, accessibility |
| D3 | Implementation Correctness | 10 | implementation, tests, coverage, unit, integration |
| D4 | Code Quality | 15 | code, quality, lint, complexity, duplication |
| D5 | Security & Privacy | 18 | security, privacy, auth, owasp, secrets |
| D6 | Configuration Readiness | 8 | config, env, environment, settings |
| D7 | Performance Baseline | 8 | performance, perf, speed, vitals, latency |
| D8 | Documentation | 5 | docs, documentation, api-docs, readme, changelog |
| D9 | Infrastructure & CI/CD | 10 | infra, ci, pipeline, docker, deployment |
| D10 | Observability & Monitoring | 8 | observability, monitoring, logging, alerts, tracing |
| | **Total** | **100** | |

Security carries the most weight on purpose. The points inside each domain are in [domains.md](domains.md).

## Scoring one sub-check
- **Full points:** the criterion holds everywhere you looked, and the evidence says so.
- **Partial points:** only where the criterion has a measurable share, for example "input validated on 8 of 10 endpoints". Give the share of the points, rounded down to a whole point, and name the share in the evidence. The only other partial scores are the fixed ones written in `domains.md`: dead code (2, 1, 0), performance anti-patterns (2, 1, 0), a documentation-example or placeholder secret (2 of 4), a type checker configured but not strict (1 of 3), and the dependency scan (3, 2, 0).
- **0 points:** the criterion fails, or it could not be verified (core rule 2).
- **One cause, several checks:** a single problem costs points in every check it breaks (PII in logs fails both the privacy check and the log check). List the finding once, under the domain where it costs most, and name the other check in it.
- **N/A:** the check cannot apply to this kind of project, for example Core Web Vitals for a command-line tool. Write the reason. N/A is never a way around a failing check: "we have no tests" is a 0, not an N/A. A missing tracker, linter, CI or runbook is a 0 for that check and for the checks that depend on it (no tracker means the milestone check cannot be verified: 0). An unauthenticated network service is not "no authenticated surface": it scores 0 on authentication.

## Not-applicable points
N/A points leave both sides of the fraction. Domain percentage = earned ÷ (domain points − N/A points). Total = sum of earned ÷ sum of applicable points × 100. Compare the unrounded total with the thresholds (84.95 is Conditional); show it with one decimal. A domain whose checks are all N/A drops out of the scan and is listed as such. State the applicable maximum in the scorecard so the owner can see what the 100 is made of.

## Failed or unverified
A check **fails** when everything you can read shows it is absent or wrong. It is **not verified** when the answer lives where you cannot read it: a hosted tracker, a CI system with no remote in the repository, a cloud console. Both score 0. Only the second goes into the scorecard's "Not verified" list, with what would settle it. A repository with no CI file and no remote is both: score 0, a High finding, and a line in "Not verified" because CI may run elsewhere.

## Severity
| Severity | Meaning |
|---|---|
| Critical | Blocks deploy: an exploitable security flaw, a live secret in the repository, a failing build or test run on the release commit, a data-loss path without a safeguard. |
| High | Fix before launch, or the owner accepts the risk in writing in the Go/No-Go. |
| Medium | Fix in the next sprint. |
| Low | Backlog. |

Fixed severities, so that two scans of the same project agree. These zero scores always carry the severity shown; any other finding takes the meaning above.

| Finding | Severity |
|---|---|
| A network service with no authentication on routes that are not public; a live or unverifiable secret in the repository; a failing test assertion or a red CI run on the release commit; a destructive migration without a safeguard | Critical |
| No test suite; a test runner that does not start; no CI at all; a placeholder or example secret in code that ships; a High or Critical advisory with a fix not applied | High |
| No linter, formatter or type checker configured; no tracker; no specs; no runbook; no baseline measurement; no alerting | Medium |
| A check that is only partly met and has no effect on safety or reliability (for example a changelog that is one version behind) | Low |

## Blocker rules
Evaluate all four and show every row in the scorecard. The first rule that triggers, in this order, is named as the decider; later triggered rules are listed as well. Only the Quality Floor lets the total decide the rest of the verdict.

1. **Zero Domain.** An applicable domain earns 0 points, whatever the reason (failed or unverified): verdict Not Ready.
2. **Security Floor.** D5 below 50% of its applicable points (below 9 of 18 when nothing is N/A): verdict Not Ready.
3. **Open Critical finding.** Any: verdict Not Ready. A Critical finding is by definition one that blocks deploy.
4. **Quality Floor.** D4 below 50% of its applicable points (7 of 15 or less when nothing is N/A): the verdict is capped at Conditional, whatever the total.

With no blocker triggered, the total decides.

## Verdict
| Total | Verdict | What it means |
|---|---|---|
| 85 or more | Production Ready | May go on to the release step. The owner still decides. |
| 70 up to (not including) 85 | Conditional | Fix the Medium and High findings, then rescan. |
| below 70 | Not Ready | Fix the Critical and High findings, then rescan. |

## Partial scans
`quick` and `domain` scans do not cover the whole project, so they give no verdict and no Go/No-Go. Report the domain scores and percentages, evaluate every blocker rule the scanned domains allow (Zero Domain and Open Critical for any scanned domain; Security Floor needs D5, Quality Floor needs D4), and say "Indicative only". For `quick`, the four domains carry 51 of the 100 points when nothing is N/A; show the percentage of the applicable points of those four domains, not a figure out of 100.

## Rescan
Load the previous scorecard (the path the requester gives, or the newest file in the folder where a scorecard was saved; if there is none, say so and run a full scan with no delta). Run the full scan again, then show for each domain previous, current and difference, list regressions first, then resolved findings, then the verdict change. A domain that dropped, or a check that passed before and fails now, is a regression and gets a warning even when the total went up.
