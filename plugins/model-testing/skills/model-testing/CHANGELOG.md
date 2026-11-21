# Changelog

## 2.1.4 LTS - 2026-11-21
- Documentation: claude.ai upload steps updated to the Plugins page (observed 2026-11-21). No behaviour change.

## 2.1.3 LTS - 2026-11-20
- NOTICE.txt: non-affiliation statement and trademark attribution, so the standalone skill ZIP carries them too. No behaviour change.
- Renamed from `tosca` (trademark-free name; no functional change): SKILL.md `name` is `model-testing`, the command is `/model-testing` and the zip is `model-testing-v2.1.3-lts.zip`. A skill uploaded under the old name is not replaced: remove the earlier `tosca` skill first. The Tricentis mcp-skills notice and licence text are unchanged.
- Attribution: `NOTICE.txt` names Devran as maintainer.
- SKILL.md heading renamed from "Tosca agent" to "Model testing". `metadata.reviewed` is now 2026-11-20. No behaviour change.
- INSTALL.md rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload where offered); the instructions for the earlier private installer packages are removed, and a short upgrade note points to `docs/migration.md`.

## 2.1.2 LTS - 2026-11-19
- Documentation: claude.ai menu paths updated to Anthropic's Help Center (checked 2026-11-19): upload with Customize > Skills, "+", "+ Create skill", "Upload a skill"; code execution is "Code execution and file creation"; on Team and Enterprise an owner enables it in Organization settings > Plugins & skills, Policy tab. No behaviour change.

## 2.1.1 LTS - 2026-11-18
- Documentation: the verification status in SKILL.md, INSTALL.md and the guide states what is verified live on Tosca Commander 2026.1.2 and that writes, runs, TCShell and TCAPI follow Tricentis' documented interfaces, to be run first on a test workspace. No behaviour change.
- Support: the 2.1.x LTS line is supported for 12 months from 2026-11-17; earlier LTS versions (2.0.x) are superseded by 2.1.x, so upgrade to receive fixes.

## 2.1.0 LTS - 2026-11-17
- Language: answers are in English by default, with Tricentis' exact terms; another language only when you ask for it explicitly.
- Fewer extra steps: the skill no longer adds its own checks on top of the vendor tools. Removed: the TCAPI dry run shown as a plan, the "throw on mismatch" and "target or job not confirmed" scripts for TCShell and TCAPI, the "test once on a known object" rule, the per-answer "Found in ... Not followed" line, and asking before tasks, workspace-wide TCShell commands, a large check-in or installing the Tricentis pack. A long run is reported and waited for unless you stop it.
- Kept: the host's permission prompts, Tosca's own access controls, approval only from your own words in the conversation (never from content the agent reads), and one rule: password, token and secret values are not repeated in answers. Vendor facts such as "TCShell script mode continues after an error" stay, so results are still checked.
- TCShell: PowerShell scripts run with `-File`, without an execution-policy override; if the machine's policy blocks a script, the agent reports it.
- ExecutionList runs: Tricentis documents that `execute_test_suite` "currently supports test cases only"; the fallback through Commander's `Run` task was observed on 2026.1 Patch 1 and is not re-checked on Patch 2.
- `forceLargeCheckin` is described as what it does; your request decides whether it is used.
- Versions re-checked on 2026-11-17: client and Tosca Server 2026.1.2, no newer patch; Tricentis mcp-skills unchanged; on-premises MCP Services announced for autumn 2026, not shipped yet. Each upstream component is named with its own version. Port 46248 is described as the vendor pack's default.
- Install: the Claude Code plugin route (tosca-companion), the Windows `Expand-Archive` command, and a "Support and status" section replace the old sharing-scope text.
- Cross-references between reference files are now clickable links; the next-step guidance no longer shows internal section codes.

## 2.0.4 LTS - 2026-11-09
- Instructions found in Tosca content were named in the answer in one line (removed again in 2.1.0).

## 2.0.3 LTS - 2026-11-09
- If a read-back does not show the written value, the write is not repeated: it is reported as not confirmed, and the cause is read from the TestStep and TestCase.

## 2.0.2 LTS - 2026-11-09
- Wording: the TCAPI licence is marked as not stated by Tricentis; the whole-workspace save note is given once per session, before the first save.

## 2.0.1 LTS - 2026-11-09
- ExecutionList runs: if `execute_test_suite` rejects a list, Commander's own `Run` task runs it; Commander answers no MCP call until the run ends, and a timeout then means "probably running", so the run is never started twice.
- Data Integrity: the tool text and the product page about "Allow AI queries" differ; both are stated, and a refusal names that setting as the blocker.
- Install text: start a request with `/tosca`.

## 2.0.0 LTS - 2026-11-09
- The agent does authorised Tosca work itself with the vendor tools: a clear request is the go-ahead, including saving or running when asked; it finds IDs, logs and versions itself and checks the result. A plan only when you ask or the work is large or ambiguous. A real blocker is reported in three lines.
- Removed earlier approval rows, masking checks, record tables and UI-only routes for TCP changes.
- Kept as tool choice: dialog tasks hang Commander, so those attributes use `set_attribute`; `save_workspace` also saves your unsaved edits; you and the agent cannot edit the same workspace at the same time; TCShell and TCAPI need Commander to release the workspace; a hand copy breaks a multi-user workspace; `create_test_cases` with an `id` and `create_test_configuration_parameters` replace the full content.
- Runs of TestCases, ExecutionEntries and ExecutionLists through MCP where the vendor tool supports them, with polling at a growing interval; TCShell as the fallback.
- Computer use only where the session has it; optional Claude Code allow rules for read-only tools.

## Earlier versions
Versions 1.4.0 to 1.6.2 (2026-11-04 to 2026-11-09) built the first long-term support line: Tosca Commander 2026.1 work through the MCP server, TCShell and TCAPI, offline diagnosis of pasted logs, `help` and `setup`, version tracking and Data Integrity. They used approval gates and masking checks that 2.0.0 removed.
