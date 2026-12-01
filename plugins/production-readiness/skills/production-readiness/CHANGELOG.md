# Changelog

## 1.0.0 - 2026-11-28
First release, adapted from the `/preflight` workflow and the `production-readiness` skill of the kit repository (MIT).

Kept: the ten domains and their weights (8, 10, 10, 15, 18, 8, 8, 5, 10, 8), the sub-checks and their points, the thresholds (85 and 70), Zero Domain, Security Floor and Quality Floor in that order, the rule that unverifiable checks score 0, the human Go/No-Go, and the four modes (full, quick, domain, rescan).

Changed or added:
- Open Critical finding is a fourth blocker. The original defined Critical as "blocks deploy" but let a high total still read "Ready".
- Not-applicable checks are defined: their points leave both sides of the fraction and the total is normalised to 100. The original did not say how to score a library or a command-line tool.
- Partial credit is defined (whole points, rounded down, only for a measurable share).
- `quick` and `domain` scans give no verdict.
- Each sub-check now says how to verify it and when it is N/A; the commands the skill may run, and the ones it must not, are listed in `references/project-detection.md`.
- `rescan` shows the full scorecard plus the delta; the original reported changes only. "Conditional" asks for fixing Medium and High findings, where the original said medium. Scoring is by points per sub-check, where the original workflow text also described a pass-count fraction.
- Totals are compared unrounded with the thresholds. Partial scans evaluate every blocker rule their domains allow.
- The skill reads the checked-out state only and never switches branches.
- Saving the scorecard is optional and needs the requester's consent; `rescan` compares against that file.
- Dropped: the `--full` market-benchmark mode (no benchmark data to compare against), the commit-type scope table, the `/review`, `/pr` and `/deploy` lifecycle links, and references to eight other skills that this plugin does not ship.
- Failed and unverified checks are told apart (`references/scoring.md`); one problem may cost points in several checks but is listed once; the blocker table always shows all four rows.
- Tried once on a small sample project by a fresh agent following the skill; the gaps it reported (secret-shaped example values, a test runner that fails to start, type checks in dynamic languages, N/A limits for services) are closed in the references. Not tested on real projects yet.
- A second, independent review (a different model, 2026-12-01) found no contradiction in the weights but asked for changes, made before the first tag: fixed severities for the common zero scores (`references/scoring.md`); a score rule for "No scope drift" when no scope is stated and for performance anti-patterns; the build and test config and the environment files a command loads are read before it runs (a production token or URL there means ask first); secret searches print only file and line; no `docker build` unless the project's own check does it; a branch or ref is checked out by the requester, never switched to; dependency installs are asked about, not forbidden; the partial-scan template lists all four blocker rules; static sites of public content and command-line tools line up between the detection and domain tables.
