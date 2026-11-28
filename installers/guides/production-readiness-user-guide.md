# production-readiness: User Guide ({{skill_version}}, plugin {{version}})

Checks whether a project is ready to go to production. It scores the project from 0 to 100 across ten audit domains (tasks, user journeys, implementation, code quality, security and privacy, configuration, performance, documentation, CI/CD, observability), applies blocker rules that a good total cannot hide, and gives you a scorecard with the evidence behind every point. You make the Go or No-Go decision; it never deploys and never edits your project.

{{#if combined}}
This is the Claude Code plugin `production-readiness` of the Devran set, installed with the `devran-install` package. The combined guide `devran-user-guide.md` is next to this file.
{{/if}}
{{#if single}}
This is the Claude Code plugin `production-readiness` of the Devran set, installed with its own package, `production-readiness-install`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.
{{/if}}

## 1. Before you start
- [ ] Claude Code (terminal, IDE, or the Code tab of Claude Desktop), opened in the project you want to assess. It needs to read the project and run its own commands, so it does not work in claude.ai chat and has no skill ZIP.
- [ ] The project's own tools installed: dependencies, linter, test runner. The skill asks before it installs anything; checks it cannot run score 0 and are listed as "not verified".
- [ ] For a meaningful CI check: the `gh` command signed in, or a pasted link or screenshot of the latest CI run.
- [ ] A named release candidate: a branch, a commit or a tag.

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `devran-install` package that this guide came with. One installer handles all seven Devran plugins.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `production-readiness-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
{{/if}}
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
{{#if combined}}
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh production-readiness`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 production-readiness`.
{{/if}}
{{#if single}}
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
- [ ] Restart Claude.
- [ ] Check: `claude plugin list` shows `production-readiness@devran` with version {{version}} and the Status line enabled; typing `{{cmd}}` offers the skill.

The installer checks the SHA-256 of every package before it does anything else, builds one local marketplace named `devran` in `$HOME/claude-plugins/devran` (Windows: `$HOME\claude-plugins\devran`) and installs the plugins from it. The previous folder stays until the new one is installed and comes back if the install fails; the last two earlier versions are kept. Running it again is safe and updates the plugins; naming plugins adds or updates only those.

**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. This removes the `devran` marketplace and all Devran plugins together.

## 3. First use
Open Claude Code in the project and run `{{cmd}}`. The skill:
1. Reads the project and tells you in two or three lines what it found (type, stack, deployment target) and which checks it will mark not applicable. Correct it if it is wrong.
2. Scans each domain and runs the project's own lint, type check, tests, build and audit commands. It does not install, deploy, migrate or publish anything.
3. Shows the scorecard: the verdict first, then the blocker rules, the score per domain and the findings from Critical down.
4. Asks for your Go or No-Go, and offers to save the scorecard to a file.

**Modes.** Put one word after the command:

| Command | Does | Verdict |
|---|---|---|
| `{{cmd}}` | Full scan of all applicable domains | Yes |
| `{{cmd}} quick` | Tasks, code quality, security and CI only | No: indicative only |
| `{{cmd}} domain security` | One domain in depth; also `tasks`, `journeys`, `tests`, `code`, `config`, `performance`, `docs`, `infra`, `observability` | No: indicative only |
| `{{cmd}} rescan` | Full scan compared with the previous saved scorecard | Yes |

**How the score works**

| Domain | Points |
|---|---|
| D1 Task Completeness | 8 |
| D2 User Journey Validation | 10 |
| D3 Implementation Correctness | 10 |
| D4 Code Quality | 15 |
| D5 Security & Privacy | 18 |
| D6 Configuration Readiness | 8 |
| D7 Performance Baseline | 8 |
| D8 Documentation | 5 |
| D9 Infrastructure & CI/CD | 10 |
| D10 Observability & Monitoring | 8 |

Verdict: 85 or more is Production Ready, 70 to 84.9 Conditional, below 70 Not Ready. Four blocker rules are checked first and override the total: a domain at zero (Not Ready), security below 50% (Not Ready), any open Critical finding (Not Ready), code quality below 50% (verdict capped at Conditional). A check that cannot apply to the project, for example Core Web Vitals for a command-line tool, is marked not applicable and leaves the total; a check that cannot be verified scores 0.

## 4. Connections
None required. It reads the project and runs its commands. `gh` (GitHub CLI) lets it read the latest CI run; without it, give it the result yourself. A dependency audit contacts the package registry, and the skill says so before it runs one.

## 5. Limits
- It reads code and configuration and runs the project's own checks. It is not a penetration test, a load test or a compliance audit, and it cannot see settings that live only in a cloud console or a hosted tracker unless you export them.
- Performance numbers come from measurements. With no load-test or Lighthouse result, those checks score 0 with the finding "no baseline" instead of a guess.
- A `quick` or `domain` scan gives no Go/No-Go.
- The weights and thresholds are fixed. They suit a typical application; a library or a script has many checks marked not applicable, so read the applicable maximum on the scorecard.
- Not yet run against real projects of different kinds; treat the first scorecards as drafts and tell the maintainers what looks wrong.

## 6. Troubleshooting
- **Many checks show "not verified":** the tools were not installed or the commands need a service. Install the dependencies, or say which command the project uses, and rescan.
- **The skill marked a check not applicable that should count:** say so; it re-scores that check.
- **The CI check scores 0:** run `gh auth login`, or paste the link or result of the latest CI run.
- **The verdict is Not Ready although the total is high:** a blocker rule decided it (a domain at zero, security below 50%, or an open Critical finding). The scorecard names the rule. Fix that finding, then run `{{cmd}} rescan`.
- **A rescan has nothing to compare:** it needs a scorecard saved earlier. The skill offers to save one after each scan.

## 7. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

**1. Full check before a release**
- **Prompt:** `{{cmd}}`
- **Needs:** Claude Code in the project, dependencies installed.
- **Expected result:** the project type in two lines, then a scorecard: a verdict with a number, the four blocker rules, ten domain scores, and findings from Critical down, each with a file or command as evidence. It ends by asking for your Go or No-Go.

**2. A fast look at the riskiest areas**
- **Prompt:** `{{cmd}} quick`
- **Needs:** Claude Code in the project.
- **Expected result:** scores for tasks, code quality, security and CI as a percentage of the 51 points they carry, marked "indicative only", with no verdict.

**3. Dig into security**
- **Prompt:** `{{cmd}} domain security`
- **Needs:** Claude Code in the project; the dependency audit tool for your stack if you want it run.
- **Expected result:** the six security checks with evidence: secrets scan of the files and history (hits shown as file and line, never the value), dependency advisories, authentication and authorisation, input validation, headers, privacy. Findings carry a severity and a fix.

**4. Check a library or a command-line tool**
- **Prompt:** `{{cmd}} Assess this CLI for its 1.0 release.`
- **Needs:** Claude Code in the project.
- **Expected result:** the skill names the checks it marks not applicable (health check, Web Vitals, API latency) and shows the applicable maximum next to the score, so the 100 is not read as if every check had counted.

**5. See what changed after fixes**
- **Prompt:** `{{cmd}} rescan`
- **Needs:** a scorecard saved by an earlier scan.
- **Expected result:** regressions first, then resolved findings, then a table of previous and current scores per domain, and the verdict change.

**6. Explain a Not Ready verdict**
- **Prompt:** `{{cmd}} Why is this Not Ready, and what is the shortest path to Conditional?`
- **Needs:** a scorecard from the current conversation or a saved one.
- **Expected result:** the blocker rule or the domains that decide it, then the fixes in the order that moves the verdict, each naming the file or command.

**7. Run it on the release branch**
- **Prompt:** `{{cmd}} Assess this checkout against tag <last-tag>.`
- **Needs:** git, with the release branch already checked out; the skill never switches branches for you.
- **Expected result:** the scorecard names the commit it assessed; the task and documentation checks compare the changes since the tag with the changelog and the tracker.

**8. Save the scorecard**
- **Prompt:** reply "yes, save it to docs/readiness/" when the skill offers.
- **Needs:** write access to that folder.
- **Expected result:** one Markdown file with the scorecard, with no secret values in it. It is the only file the skill itself creates, and only after your yes; your project's own test and build commands write their usual output folders.

## 8. Coming from the earlier names
Nothing to migrate: this plugin is new in the Devran set and has no earlier name.

## 9. Support
Plugin {{version}} is not released yet. No long-term-support window is set for it.

## 10. Licence
Apache License 2.0 (`LICENSE.txt` in the plugin folder). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. The domains, weights, thresholds and blocker rules are adapted from the MIT-licensed `/preflight` workflow and `production-readiness` skill of https://github.com/devran-ai/kit; `NOTICE.txt` carries that notice.
