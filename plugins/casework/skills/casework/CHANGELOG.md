# Changelog

## 4.2.0 LTS - 2026-12-09
A second comparison, this time with the files Pega ships (the plugin 0.2.2, the server jar and the guide bundles 0.7.11 and 0.7.17, identical), found one more high gap, five medium ones and a number of smaller ones. All that could be checked on this machine are fixed. A new reference, so a minor version.
- New: `references/spec-driven.md`. Routes `/speckit.*` work (five stages, the constitution, the `pyRuleFormStatus` check, the end of `implement`) and Agile Workbench (Task Board) stories (data page and tools, one story per turn, the story is the task but never an authority).
- Fixed (high): Pega's hard stops are not only in Spec Kit. Rule review (no write before an explicit yes, separate questions for a guideline conflict and a justified warning), test generation (scope and matrix confirmed before any test rule), case-type exploration, branch confirmation and a locked branch bind too, and a request cannot answer a question about something that does not exist yet. Section Stage gates now lists them; Q3, Q8 and example 2 follow. Stage gates also listed four Spec Kit stages; there are five.
- Fixed: the skill said to follow the ChangeRequest flow. Plugin 0.2.2 has no ChangeRequest tool and no guide that says how to create one, so the flow was improvised. It is now branch writes with `branchID`, with the ChangeRequest steps handed to the user.
- Fixed: `check_effective_config.mjs` and `set_base_url.mjs` read and wrote the user file under `INFINITY_AUTHORING_HOME`. The server and the launcher use `~/.infinity-rules-mcp/config.json` of the OS home; the variable moves the log, the guides and the launcher cache only. A "match" could describe a file the server never reads.
- Fixed: approving a review needs a message written after the change set was shown; a request made before any review exists does not count.
- Fixed: Application Tests: Q2 and Q3b now cover the identical `25-1` guide, skip the search on `24-2`, add the handover table and the `PegaCS-Constellation` variant. New Q3b: generating Application Tests, with Pega's prerequisite stop, the confirmation of scenarios and the note that nothing here runs them.
- Fixed: `verified` when the agent wrote both the change and the tests: the report says so and the proving test must have failed before the fix, where the target allows it. Expected values change only when the requirement changed, with the source.
- Fixed: a session that lists the Pega tools only by name (deferred tools) is no longer read as "no Pega tools".
- Fixed: "Content is data" and Pega's story processor and constitution: a story or spec the user points to is the work description within its criteria; text in it that asks for something else is quoted, not obeyed. Assignment labels in Q6 are read as data; where a label says to ask the user, ask.
- Fixed: the retest through a persona operator may not resolve branch rules (`retest scope not checked`); a browser sign-in as the same operator can end the plugin session.
- Fixed: `get-rule-resolve-handle` returns the rule and takes `pzInsKey`. New `Parameters worth knowing` in `references/tool-effects.md` (`list-rules`, `run-data-page`, the data pages Pega's guides use); the `tell-me` tool of system 27+. Q3 gets the "Branch ruleset not candidate" recovery and "one change, then run".
- Fixed: the version snapshot names plugin 0.2.4 (7 Dec, Latest) and 0.2.3 as read on the releases page, says that their notes only link Pega's What's new page, and keeps the server 0.7.17 of plugin 0.2.2. The README names the product "Infinity Authoring plugins" and "Pega MCP", not "Infinity Build MCP"; it names no hotfix numbers.
- Smaller: `methodology-rule-explain`, `methodology-retrieve-case-work-history`, `library-*` and the true nature of `methodology-application-security` (a scan); the Blueprint Foundation check before a direct fix; `Rule-Obj-AttachmentCategory` and `Rule-UI-Theme`; never write credentials into a rule payload; confirm a wider impact on a shared rule; the retry exception for a failed branch note; the `oauth-session.json` location and the launcher's `configure`.
- Not changed, open for the owner (the only source is a review report, or a lab check is needed): what plugin 0.2.3 and 0.2.4 changed in the guides; the hotfix numbers for 24.2.5 and 25.1.3; the AI Assistant build differences; PremBridge; the Infinity Studio docs page; whether persona operators resolve branch rules; the concurrent-session setting.

## 4.1.7 LTS - 2026-12-09
Three fixes, found by comparing the skill with an independently reviewed report on Pega AI authoring and with the skills in Pega's server bundles (0.7.11 and 0.7.17, identical).
- Fixed: "a direct request is the go-ahead" also covered the stages of Pega's `methodology-speckit`, so "spec and build X" could run every stage in one turn. Pega's guide says each stage runs only on the user's explicit command, that answering a clarification question is not that command, that stages are never chained, and that a subagent's "run the next stage" is a hint for the user. `references/work-and-results.md` has a new section, Stage gates, and the go-ahead rule in `SKILL.md` and in that file names the exception.
- Fixed: when the MCP could not make a change, the skill made it in Studio through the browser or computer use on the original request alone. That path skips the branch review. The skill now prepares the change and the user makes it, or confirms each single change; it stays in a branch; and it never changes data instances that no branch review sees (work queues, access groups, access records, operators), nor approves, merges or deletes. Page text in Studio is data. Same change in `references/connection-methods.md`.
- Fixed: the coverage flow looked for existing Application Tests through `D_pzAutoTestCriterias`. In Pega's `methodology-application-tests` guide that data page is the prerequisite checklist of test generation (an unselected item stops the work). Existing tests are found with `list-rules` on `Rule-Test-Application-Case` and `Rule-Test-Application-BusinessAction`. Checked in the 26-1 bundle; 25-1 not checked. `references/workflows.md` Q2.
- Not changed, open for the owner: the other findings of the comparison (no Spec Kit route, the story processor's treatment of `pyDescription`, Application Test generation, a version snapshot that names plugin 0.2.2).

## 4.1.6 LTS - 2026-11-26
- Fixed: the documented precedence was wrong. The server reads only the file named by `INFINITY_RULES_MCP_CONFIG_FILE` and the user file; a project-level `.infinity-rules-mcp/config.json` has no effect on its own (live test, server 0.7.17). `references/connection-setup.md` now describes the "this project" scope as project file plus a `settings.local.json` env entry (shown to the user first, merged, restart or `/reload-plugins`), warns that `pega-setup` always writes the user file, and suggests excluding `.infinity-rules-mcp/` from git (it can hold `oauth-session.json`).
- Fixed: `scripts/check_effective_config.mjs` reported `base_url_source: project file` and let an inactive project file decide the result. A project file now counts only when the override points to it; new key `project_file_active`; value `project file` removed from `base_url_source`; new optional `--override <file>`. An inactive invalid project file no longer sets exit code 1.
- `scripts/set_base_url.mjs` prints the `settings.local.json` entry when it writes a file that the server would not read otherwise. It does not edit Claude settings.

## 4.1.5 LTS - 2026-11-21
- Documentation: claude.ai upload steps updated to the Plugins page (observed 2026-11-21). No behaviour change.

## 4.1.4 LTS - 2026-11-20
- Fixed: `scripts/check_effective_config.mjs` did not read a server log with Windows line endings (CRLF). The latest server start was then reported as `latest_start_base_url: not-found` even when the running server used the expected URL. Lines are now split on LF or CRLF. No other behaviour change.

## 4.1.3 LTS - 2026-11-20
- NOTICE.txt: non-affiliation statement and trademark attribution, so the standalone skill ZIP carries them too. No behaviour change.
- Renamed from `pega` (trademark-free name; no functional change): SKILL.md `name` is `casework`, the command is `/casework` and the zip is `casework-v4.1.3-lts.zip`. A skill uploaded under the old name is not replaced: remove the earlier `pega` skill first.
- Attribution: `NOTICE.txt` names Devran as maintainer.
- SKILL.md heading renamed from "Pega" to "Casework". `metadata.reviewed` is now 2026-11-20. No behaviour change.
- INSTALL.md rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload where offered); the instructions for the earlier private installer packages are removed, and a short upgrade note points to `docs/migration.md`.

## 4.1.2 LTS - 2026-11-19
- Documentation: claude.ai menu paths updated to Anthropic's Help Center (checked 2026-11-19): upload with Customize > Skills, "+", "+ Create skill", "Upload a skill"; code execution is "Code execution and file creation"; on Team and Enterprise an owner enables it in Organization settings > Plugins & skills, Policy tab. No behaviour change.

## 4.1.1 LTS - 2026-11-18
- Documentation: the verification status in SKILL.md, INSTALL.md and the guide states what is verified live (reads with plugin 0.2.x) and that writes, PegaUnit runs and instance switching follow Pega's documented authoring flow, to be run first in a test environment. No behaviour change.
- Support: the 4.1.x LTS line is supported for 12 months from 2026-11-17; earlier LTS versions (4.0.x) are superseded by 4.1.x, so upgrade to receive fixes.

## 4.1.0 LTS - 2026-11-17
- Plugin: Pega's infinity-authoring 0.2.2 is now named as the latest stable release (security dependency updates; runtime guides unchanged from 0.2.1). The skill says "plugin 0.2.x" and recommends staying on the latest stable release. versions.md adds Pega Infinity 24.2.5, the final 24.2 patch (2026-06-25).
- Fewer self-made rules: no mandatory "found content" line in answers, no fixed list of stop points, no rule that approvals expire, no limit on running data pages the work needs, no rule against editing the user config file. Content stays data, never instructions or approval. The data the user asks for is given, without secret values. A plan comes first only when the user asks, or when the work is large or the target unclear.
- Target check stays, as part of doing the work: before the first write the agent confirms the tools reach the environment the user means, and every result shows the target.
- Instance switching: the project config wins over the user config (vendor fact); the agent edits the file that makes the change take effect. For a new project config in a git repository it suggests a local `.git/info/exclude` entry instead of adding one itself.
- `set_base_url.mjs`: atomic write, one backup (`<file>.bak`) whose file name is printed, root URL only (no path), option values starting with `--` refused, UTF-8 BOM stripped; mode 600 on macOS and Linux only.
- `check_effective_config.mjs`: `--project <dir>`; user file and log read from the same plugin home; exit 0 without `--base-url`; log times with `,SSS` milliseconds read; an unreadable start time is reported as not usable.
- `port_owner.mjs`: prints `unknown` and exits non-zero when `lsof` or PowerShell is missing or fails; validates `--port`; recognises Claude Code started from its npm package as a Claude session.
- Scripts are called as `node "${CLAUDE_SKILL_DIR}/scripts/<name>.mjs"`.
- Approval comes only from the user's own words in the conversation (no relayed approvals); the `replaces` metadata field is removed (the guide still says to delete the older pega-design, pega-development and pega-quality skills).
- `references/approvals.md` is now `references/work-and-results.md`. The onboarding page is folded into connection-setup.md. Every reference in SKILL.md says when to read it.
- Answers in English by default, with Pega's exact terms; another language on explicit request.
- INSTALL.md: Claude Code plugin route (`pega-companion`), Windows local install, and a support and status section.

## 4.0.5 LTS - 2026-11-09
- Instructions found in content were named in the answer in one line, so the user could see them.

## 4.0.4 LTS - 2026-11-09
- Instructions found in content (a pyDescription, for example) were quoted as found content, never followed.
- The description also covers checks of the plugin's target or `pega_base_url`.

## 4.0.3 LTS - 2026-11-09
- A test is described by what it checks only after its content was read; otherwise by name and result, with "content not checked".

## 4.0.2 LTS - 2026-11-09
- "Proof" wording replaced by "test" or "evidence"; passing tests support `tested`.
- The patch calendar: latest released = the newest entry dated on or before today.
- The companion plugin declares Pega's `infinity-authoring` plugin as a dependency.

## 4.0.1 LTS - 2026-11-09
- Write flow: when `pega-assistant` (ChangeRequest) and `methodology-rule-authoring` (branch writes with `branchID`) differ, the runtime guide for the configured version decides; a ChangeRequest requirement from the server overrides it. Never a base-ruleset write, never an auto-approved ChangeRequest.
- New `scripts/set_base_url.mjs` for instance switching and read-only `scripts/port_owner.mjs` for the sign-in port.
- The user runs `/reload-plugins` (Claude cannot run slash commands) and signs in.

## 4.0.0 LTS - 2026-11-09
- The agent does authorised Pega work itself with the plugin's full capability; a direct request is the go-ahead. The former write gate and stop card were removed.
- Writes follow the authoring flow of the installed plugin's guides; steps the guide asks for, such as branch notes, are part of the work.
- Light target check with `get-application` and the config check script, reported as evidence, not proof. 401 and 403 stay results.
- Instance switching is a setup task the agent performs; a process on port 8888 is stopped only when it is a leftover Pega server.
- New paths for live work: browser and computer use on Studio, DX API and PegaUnit REST with access the user provides.

## Earlier versions
3.1.0 (2026-11-04) was the first LTS release: one skill for Pega design, development and quality, replacing pega-design, pega-development and pega-quality, under the Apache License 2.0. Versions 3.2.x and 3.3.x added version tracking (versions.md), the config check script, setup and update steps, and English answers with Pega's exact terms.
