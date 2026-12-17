# Versions: installed, latest stable, tested

Keep these three apart in every answer. A value here is a dated snapshot, not a live fact. A snapshot older than 3 months is never given as the latest: look it up first (the releases page, the patch calendar), then answer with the date you read it.

## How to read each
| Component | Installed | Latest stable (snapshot, with the date it was read) | Tested by this skill |
|---|---|---|---|
| Plugin `infinity-authoring@Pega` | `claude plugin list` | Snapshot 2026-12-09, from the [releases page](https://github.com/pegasystems/infinity-ai-plugins/releases): 0.2.4 (7 Dec) is marked Latest; 0.2.3 (2 Dec) before it; 0.2.2 (5 Nov) before that. The notes of 0.2.3 and 0.2.4 only link Pega's "What's new in Pega Infinity Authoring Plugins" page: they state no server or guide versions, and what changed in the guides is `not checked` (only 0.2.2 is installed here). 0.2.2: security dependency updates, guides unchanged from 0.2.1. 0.2.1 (2026-10-29) contains the server 0.7.11 and the guides 0.1.14 | Reads on 0.2.1; no live writes or test runs with plugin 0.2.x |
| MCP server and guide pack | Shipped with the plugin; [releases](https://github.com/pegasystems/infinity-ai-plugins/releases) | Guides 0.1.14 (unchanged in 0.2.2); server 0.7.11 in 0.2.1 and 0.7.17 with plugin 0.2.2 (the server jar in `~/.infinity-rules-mcp/dependencies`, live-tested); for 0.2.3 and 0.2.4 see the release notes and Pega's What's new page, not read here | Same as the plugin |
| Guide folder | `latest_start_guide_folder` from `scripts/check_effective_config.mjs`; with no key and no `PEGA_INFINITY_VERSION` the plugin uses `26-1` | `24-2`, `25-1`, `26-1` | `26-1` reads; `24-2` and `25-1` read as files only |
| Pega Infinity | Read it yourself: the Studio header through the browser, or what the user stated. `get-application`'s built-on stack can show a lower number (observed) | 26.1.2, available 2026-12-04 (Pega Academy release-notes topic, read 2026-12-17; see sources.md). 25.1.4 (2026-10-01) and 24.2.5 (2026-06-25, the final 24.2 patch), from search results on 2026-11-17, not re-checked. [Pega patch calendar](https://support.pega.com/pega-infinity-patch-calendar): latest released = newest entry dated on or before today; later entries are planned | Reads on 26.1.1; Studio paths observed on 26.1.2 (studio-navigation-26.md); nothing on 24.2 or 25.1 |

A value not read in this session is `not checked`. Plugin older than the latest stable: say so in one line and update it when the user wants (connection-setup.md); recommend the latest stable release, never advise skipping it. A release marked prerelease on the releases page is not the latest stable. Version 0.1.x is not supported here: it has another name and tool prefix; reinstall (connection-setup.md). Never present a 26.1 observation as true for 24.2 or 25.1. Installed plugin newer than the snapshot here (0.2.4): the guides it ships decide rule structure, not this file; say that the skill was last checked against an older plugin.

## Support floors (official, [plugin README](https://github.com/pegasystems/infinity-ai-plugins))
26.1 or later. 25.1.3 or later and 24.2.5 or later after contacting Pega Support: the user's administrator asks Pega Support to enable the plugin's server-side support on that version. The README (read 2026-12-09) names no hotfix; a source that does is `not checked`. Below these: offline analysis only.

## Differences between guide folders (guide pack 0.1.14, observed in the files)
- `methodology-application-tests` and the Application Test rule types: not in `24-2`.
- `Rule-AI-Agent`, `Rule-AI-Tool`, `Rule-Service-MCP`: not in `24-2`.
- `Rule-Obj-CaseType`, `Rule-RuleSet-Branch`, `Rule-RuleSet-Name`, `Rule-RuleSet-Version`: supported list of `24-2` only, although guides exist in the others.
- `methodology-rule-authoring`, `methodology-rule-review`, `rules-rule-test-unit-case`, `rules-rule-declare-decision-table`: the same in all three.
- `Rule-Obj-AttachmentCategory` and `Rule-UI-Theme` have guides in all three folders but are on no supported list. The server registers 38 rule-type builders against 32 on the `26-1` list (the same six extra types; log of the server start). The guide list decides what to promise: follow it.
- `methodology-application-tests` and its two rule-type guides are identical in `25-1` and `26-1` (`diff -rq`, 2026-12-09); `24-2` has none, and its `methodology-generate-tests` says Application Test authoring is available only from release 25.1.
- On every folder: Activity with `pyActivityType=AUTOMATION` is not supported; `Rule-Obj-Class` is create only.
For another pack, read the Supported rule types section of `AGENTS.md` in the version folder under `~/.infinity-rules-mcp/dependencies/`.
