# production-readiness

Claude Code plugin that ships the `production-readiness` skill (version 1.0.0).

The skill scores a project from 0 to 100 across ten audit domains: task completeness, user journeys, implementation, code quality, security and privacy, configuration, performance, documentation, CI/CD, and observability. Security carries the most weight (18 points), code quality the next (15). Three blocker rules (a domain at zero, a security score under 50%, an open Critical finding) override the total, and a weak code-quality score caps the verdict at Conditional. Every point cites evidence; a check that cannot be verified scores 0. The skill ends with a scorecard and asks you for the Go or No-Go. It never deploys and never edits your project.

It reads code and configuration and runs the project's own lint, type, test, build and audit commands. It is not a penetration test or a load test.

Claude Code only: the skill needs read access to the project and a shell.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install production-readiness@devran`. The catalog becomes installable with the first promoted release; until then nothing is released.

## Use
Run `/production-readiness:production-readiness` in the project directory. Add a word to pick the mode:

| Command | Does |
|---|---|
| `/production-readiness:production-readiness` | Full scan of all applicable domains, with a verdict |
| `/production-readiness:production-readiness quick` | Security, code quality, tasks and CI only; indicative, no verdict |
| `/production-readiness:production-readiness domain security` | One domain in depth; indicative, no verdict |
| `/production-readiness:production-readiness rescan` | Full scan compared with the previous saved scorecard |

The skill offers to save the scorecard as a file; that is the only file it creates in your project, and only if you agree. The project's own test and build commands write their usual output folders.

## Contents
- `skills/production-readiness/`: the skill. `SKILL.md` has the rules and steps; `references/` has the domain checklist, scoring rules, project detection and the scorecard formats.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). The domains, weights, thresholds and blocker rules are adapted from the MIT-licensed `/preflight` workflow and `production-readiness` skill of the kit repository (https://github.com/devran-ai/kit); `NOTICE.txt` carries that notice. Not affiliated with, endorsed by or sponsored by Anthropic, PBC. Claude and Claude Code are trademarks of Anthropic, PBC; the names are used only to describe compatibility.
