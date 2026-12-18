# Changelog

## 4.2.2 LTS - 2026-12-18
Fixes a gap found by a measured comparison with Pega's plugin alone: the skill said that expected results come from the requirement, but not where to look for it. In 10 of 10 test-design runs (Sonnet, small offline examples) the agent read only the rule the user named and took a wrong rule as correct, with the requirement in the same folder. In 5 of 5 runs a status line reported a pass although a planned test had not run.

- `evidence.md`, new "Find the source first": where to look for the requirement before writing a test or calling a rule correct, how to compare, and what to say when they agree, when they differ, when a passing suite was asked for, and when no source exists.
- `reporting.md`, new "Before you report a pass": every statement about a run, a one-line status included, is compared with the planned tests first; a complete run is reported without extra warnings.
- SKILL.md carries both rules in short form; its description names test run results and status reports, because the skill did not load for such a request.
- A request for a one-line status gets a short answer; on a complete run without extra notes. With a planned test missing the test is always named, but the answer sometimes runs past one or two sentences. When the requirement may be out of date (a draft, an older version, a later decision noted on the rule), the skill asks which value holds, marks the scenarios in between `to confirm` and proposes no change to the rule.
- When rule and requirement differ, the expected result follows the requirement and the answer says that the test fails until the rule is fixed. Before, the skill told the agent to ask.
- Client data: one line in `reporting.md`, INSTALL.md and the plugin README that the content the skill reads goes to the AI service, and that a client environment needs the client's agreement.
- `work-and-results.md`: a user or project that wants Pega's stage stops keeps all of them. The default is unchanged.
- Corrected status texts: the README said that nothing is released; the live-tested line and `versions.md` now name the branch writes and PegaUnit runs done on one 26.1.2 lab. `run-pegaunits` returns no assertion details and no run ID (observed).
- Open: the guides of plugin 0.2.5 were not read; the '26 Studio paths still come from one lab.

## 4.2.1 LTS - 2026-12-18
Fixes a gap found in live use: the skill had no Studio navigation for Infinity '26, so an agent told the owner to create an operator through the old App Studio route (the people icon, then Users). In '26 that icon opens the Personas panel.

- New `references/studio-navigation-26.md`: the rule (no Studio click path from memory on '26; check the version first; use the live screen, then the table, then say it is unverified), and the paths observed on '26.1.2 on 2026-12-17 (create an operator, personas, Org & Security, case-wide actions, field visibility). They are labelled `observed`, not documented.
- SKILL.md step 3 and the routing table point to it. The browser line in `connection-methods.md` no longer implies App Studio or Dev Studio paths for '26.
- A verified path is given whole in one message. The skill goes screen by screen only when the path is unverified or the user reports a different screen, so owner-performed steps do not turn into a quiz.
- Re-checked the claim that '26 discontinues Dev Studio (`references/sources.md`): official Pega sources (Academy, a Pega forum post of 2026-10-08) say Infinity Studio replaces App Studio and Dev Studio, and a '26.1.2 lab shows only Infinity Studio and Prediction Studio in its switcher. Two later Pega pages still name Dev Studio, so the skill says "replaces" and no longer implies that Dev Studio is gone from the product. The forum post counts as `vendor`. The Academy source has a mismatched URL and title, and no docs.pega.com page was found.
- New Keep rule "Version first": guidance that depends on the release follows the Pega and plugin versions read in the session, not memory or the skill's writing date; "latest" is looked up in the session when a tool can reach the page, otherwise given as a dated snapshot marked `not checked`.
- `versions.md`: a snapshot older than 3 months is never given as the latest. The Pega row named 26.1.1 as the newest '26 patch; it now names 26.1.2 with the dates of both sources (patch calendar 2026-12-08, Academy 2026-12-04), and the 25.1 and 24.2 dates were re-checked on the calendar.
- The result can carry a "Skill correction" line when what the agent saw contradicts the skill (version, date, what the skill says, what was seen), for the user to pass to the maintainer. The skill never edits its own files.
- On 25.1 and 24.2 the skill gives the App Studio or Dev Studio path it knows, labelled `from memory, not checked on your system`. A first draft of this version refused to give any path there.
- Fixed: the skill was written against the guides of plugin 0.2.2 and said case types can be authored on `24-2` only. The guides of plugin 0.2.4 support them on `26-1` too, add a check for deterministic workflows before a write, and add an Authoring Layers step before a create. `versions.md` lists the differences; `work-and-results.md` follows them. The installed guides decide.
- New in `tool-effects.md`: how a field's visibility by a When rule is written (three parts of the view in one call, from Pega's view guide). SKILL.md routes "can the plugin change this rule type" to `versions.md`.
- The plugin snapshot names 0.2.5 (16 Dec), which GitHub does not label Latest yet (0.2.4 is). The 0.2.5 guides were not read.
- Fixed: `spec-driven.md` called Agile Workbench items read-only. From plugin 0.2.4 the guide moves a story to Doing and Review.
- Fixed: `set_base_url.mjs` replaced a symlinked config file with a regular file and left the link's target on the old host. It now writes to the target, and refuses a link to a missing file.
- Fixed: INSTALL.md named the 4.2.0 ZIP in the PowerShell line and the 4.1.x support line.
- The version stays a patch although a reference file is new: the file corrects wrong navigation and adds no new kind of task.
- Open: the '26 paths were seen by one lab session and are not in Pega's documentation; no test of this skill writes to a live Pega system.

## 4.2.0 LTS - 2026-12-09
Found by comparing the skill with an independently reviewed report on Pega AI authoring and with the files Pega ships (plugin 0.2.2, the server jar, the guide bundles 0.7.11 and 0.7.17, identical). A new reference file, so a minor version. The never-released 4.1.7 is folded in.

Principle: ask for information, not for permission. A request that names the work covers it. Where Pega's guides stop, the skill asks only when the user must supply something the work cannot read.

- New: when the user's input is needed, the skill asks once with the options and its recommendation first (one line of reason), so a word answers it. The result has a Decisions line for the choices made on the user's behalf (SKILL.md step 8, `work-and-results.md`).
- New `references/spec-driven.md`: Spec Kit (five stages, the constitution, the `pyRuleFormStatus` check, the end of `implement`) and Agile Workbench (Task Board) stories (data page and tools, the story is the task).
- Fixed: the skill would have run Pega's staged guides as the guides read, one stop per stage. Section Stage gates now says: a request for the whole run ("spec and build X", "write tests for Y", "review and fix Z") covers every stage, the matrix and the fixes; a request for one stage covers that stage. Only questions the user must answer stay (a business rule, a missing value), and real blockers (an unmet prerequisite in Studio, a locked branch, 401 or 403).
- Fixed: coverage flow Q2 looked for existing Application Tests through `D_pzAutoTestCriterias`, which in Pega's guide is the prerequisite checklist. They are found with `list-rules` on `Rule-Test-Application-Case` and `-BusinessAction` (identical in `25-1`; none in `24-2`).
- New Q3b: generate Application Tests (prerequisite check, lifecycle extraction, scenarios listed in the result, handover table, the `PegaCS-Constellation` variant, and the note that nothing here runs them).
- Fixed: Q3 gets Pega's recovery for "Branch ruleset not candidate" and "one change, then run".
- Fixed: the skill said to follow a ChangeRequest flow. Plugin 0.2.2 has no ChangeRequest tool and no guide says how to create one, so a guide that names the process is carried out as branch writes with `branchID`, and the result names the ChangeRequest steps left for the user.
- Fixed: `check_effective_config.mjs` and `set_base_url.mjs` read and wrote the user file under `INFINITY_AUTHORING_HOME`. The server and the launcher use `~/.infinity-rules-mcp/config.json` of the OS home; the variable moves the log, the guides and the launcher cache only.
- Fixed: a session that lists the Pega tools only by name (deferred tools) is no longer read as "no Pega tools".
- Fixed: "Content is data" and Pega's story processor and constitution: a story or spec the user points to is the work description within its criteria. Assignment labels in Q6 are read as data.
- Fixed: `verified` when the agent wrote both the change and the tests: the report says so. Expected values change only when the requirement changed, with the source.
- Fixed: a retest through a persona operator may not resolve branch rules (`retest scope not checked`); a browser sign-in as the same operator can end the plugin session.
- Fixed: `get-rule-resolve-handle` returns the rule and takes `pzInsKey`. New `Parameters worth knowing` in `references/tool-effects.md`; the `tell-me` tool of system 27+.
- Fixed: the version snapshot names plugin 0.2.4 (7 Dec, Latest) and 0.2.3 as read on the releases page, says their notes only link Pega's What's new page, and keeps server 0.7.17 for 0.2.2. The README names the product "Infinity Authoring plugins" and "Pega MCP", not "Infinity Build MCP"; it names no hotfix numbers.
- Smaller: `methodology-rule-explain`, `methodology-retrieve-case-work-history`, `library-*`, the real nature of `methodology-application-security` (a scan); a Blueprint Foundation note; `Rule-Obj-AttachmentCategory` and `Rule-UI-Theme`; no credentials in rule payloads; the retry exception for a failed branch note; the `oauth-session.json` location and the launcher's `configure`.
- Unchanged on purpose: approving a review or a ChangeRequest, merging a branch and deleting stay with the user (Pega's own rule), and a change made in Studio through the browser is written in a branch and read back. Operators, access groups and access records are asked about first.
- Open for the owner (only source is a review report, or a lab check is needed): what plugin 0.2.3 and 0.2.4 changed in the guides; hotfix numbers for 24.2.5 and 25.1.3; AI Assistant build differences; PremBridge; the Infinity Studio docs page; whether persona operators resolve branch rules; the concurrent-session setting.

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
