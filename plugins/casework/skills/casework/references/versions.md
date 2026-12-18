# Versions: installed, latest stable, tested

Keep these three apart in every answer. A value here is a dated snapshot, not a live fact. Asked for the latest: look it up in this session when a tool can reach the page (the releases page, the patch calendar) and answer with the date you read it. With no such tool, give the snapshot with its date and say `not checked`. A snapshot older than 3 months is never given as the latest.

## How to read each
| Component | Installed | Latest stable (snapshot, with the date it was read) | Tested by this skill |
|---|---|---|---|
| Plugin `infinity-authoring@Pega` | `claude plugin list` | Snapshot 2026-12-18, from the [releases page](https://github.com/pegasystems/infinity-ai-plugins/releases): 0.2.5 (16 Dec) is the newest release, not marked prerelease; GitHub's Latest label is still on 0.2.4 (7 Dec). Before them 0.2.3 (2 Dec) and 0.2.2 (5 Nov). The notes from 0.2.3 on only link Pega's "What's new in Pega Infinity Authoring Plugins" page. The 0.2.4 guides were read as files (differences below); the 0.2.5 guides were not read. 0.2.2: security dependency updates, guides unchanged from 0.2.1. 0.2.1 (2026-10-29) contains the server 0.7.11 and the guides 0.1.14 | Reads on 0.2.1. On 0.2.4, in one lab on 2026-12-18: reads, branch writes (decision tables, a flow, a flow action, a case type stage, PegaUnit test cases), PegaUnit runs, cases created and worked through |
| MCP server and guide pack | Shipped with the plugin; [releases](https://github.com/pegasystems/infinity-ai-plugins/releases) | Guides 0.1.14 (unchanged in 0.2.2); server 0.7.11 in 0.2.1 and 0.7.17 with plugin 0.2.2 (the server jar in `~/.infinity-rules-mcp/dependencies`, live-tested); 0.2.4: server 0.7.23, guides 0.1.19; 0.2.5: server 0.7.26, guides 0.1.22 (release file names) | Same as the plugin |
| Guide folder | `latest_start_guide_folder` from `scripts/check_effective_config.mjs`; with no key and no `PEGA_INFINITY_VERSION` the plugin uses `26-1` | `24-2`, `25-1`, `26-1` | `26-1` reads; `24-2` and `25-1` read as files only |
| Pega Infinity | Read it yourself: the Studio header through the browser, or what the user stated. `get-application`'s built-on stack can show a lower number (observed) | 26.1.2 (2026-12-08 on the patch calendar; a Pega Academy topic says 2026-12-04), 25.1.4 (2026-10-01) and 24.2.5 (2026-06-25, the final 24.2 patch): patch calendar, read 2026-12-18. The next ones listed are 26.1.3 (March 2027) and 25.1.5 (January 2027). [Pega patch calendar](https://support.pega.com/pega-infinity-patch-calendar): latest released = newest entry dated on or before today; later entries are planned | Reads on 26.1.1; reads, branch writes and PegaUnit runs on one 26.1.2 lab (version stated by the user and seen in Studio on 2026-12-17), with Studio paths observed there (studio-navigation-26.md); nothing on 24.2 or 25.1 |

A value not read in this session is `not checked`. Plugin older than the latest stable: say so in one line and update it when the user wants (connection-setup.md); recommend the latest stable release, never advise skipping it. A release marked prerelease on the releases page is not the latest stable. Version 0.1.x is not supported here: it has another name and tool prefix; reinstall (connection-setup.md). Never present a 26.1 observation as true for 24.2 or 25.1. The guides shipped with the installed plugin decide rule structure, supported rule types and the write flow, not this file. Installed plugin newer than 0.2.4: say that the skill was last checked against an older one.

## Support floors (official, [plugin README](https://github.com/pegasystems/infinity-ai-plugins))
26.1 or later. 25.1.3 or later and 24.2.5 or later after contacting Pega Support: the user's administrator asks Pega Support to enable the plugin's server-side support on that version. The README (read 2026-12-09) names no hotfix; a source that does is `not checked`. Below these: offline analysis only.

## What plugin 0.2.4 changed in the guides (pack 0.1.19 against 0.1.14, files read 2026-12-18)
- **Case types on '26:** the `26-1` supported list now has `Rule-Obj-CaseType` and the three RuleSet types, so a case type can be created and changed there. All folders gain `Rule-Message` and `Rule-UI-Paragraph`.
- **Deterministic workflows (`26-1`):** before any rule write, check for a matching workflow (`methodology-deterministic-authoring`); the write tools are the fallback. A toggle is changed only through a workflow.
- **Agile Workbench (all folders):** a story can be moved between stages with `D_pxChangeStageV1` (spec-driven.md).
- **Authoring layers (all folders):** before a create, read `HasPegaDevelopmentAccess` from a fresh `get-application`. Absent or `false`: continue without asking. `true`: the guide asks whether the rule goes in the Platform or the Application layer.

## Differences between guide folders (guide pack 0.1.14, observed in the files)
- `methodology-application-tests` and the Application Test rule types: not in `24-2`.
- `Rule-AI-Agent`, `Rule-AI-Tool`, `Rule-Service-MCP`: not in `24-2`.
- `Rule-Obj-CaseType`, `Rule-RuleSet-Branch`, `Rule-RuleSet-Name`, `Rule-RuleSet-Version`: supported list of `24-2` only in this pack, although guides exist in the others. From pack 0.1.19 also on `26-1`; still not on `25-1`.
- `methodology-rule-authoring`, `methodology-rule-review`, `rules-rule-test-unit-case`, `rules-rule-declare-decision-table`: the same in all three.
- `Rule-Obj-AttachmentCategory` and `Rule-UI-Theme` have guides in all three folders but are on no supported list. The server registers 38 rule-type builders against 32 on the `26-1` list (the same six extra types; log of the server start). The guide list decides what to promise: follow it.
- `methodology-application-tests` and its two rule-type guides are identical in `25-1` and `26-1` (`diff -rq`, 2026-12-09); `24-2` has none, and its `methodology-generate-tests` says Application Test authoring is available only from release 25.1.
- On every folder: Activity with `pyActivityType=AUTOMATION` is not supported; `Rule-Obj-Class` is create only.
For another pack, read the Supported rule types section of `AGENTS.md` in the version folder under `~/.infinity-rules-mcp/dependencies/`.
