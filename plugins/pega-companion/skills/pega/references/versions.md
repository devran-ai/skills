# Versions: installed, latest stable, tested

Keep these three apart in every answer. A value here is a dated snapshot, not a live fact.

## How to read each
| Component | Installed | Latest stable (snapshot 2026-11-17) | Tested by this skill |
|---|---|---|---|
| Plugin `infinity-authoring@Pega` | `claude plugin list` | [Release 0.2.2](https://github.com/pegasystems/infinity-ai-plugins/releases/tag/release-0.2.2): the latest stable release; security dependency updates, runtime guides (skills) unchanged from 0.2.1; Pega's plugin manifests pin `@pega/infinity-authoring-plugin@0.2.2`. 0.2.1 (2026-10-29) is the previous release | Reads on 0.2.1; no live writes or test runs with plugin 0.2.x |
| MCP server and guide pack | Shipped with the plugin; [releases](https://github.com/pegasystems/infinity-ai-plugins/releases) | Guides 0.1.14 (unchanged in 0.2.2); server 0.7.11 in 0.2.1; for 0.2.2 see its release notes | Same as the plugin |
| Guide folder | `latest_start_guide_folder` from `scripts/check_effective_config.mjs`; with no key and no `PEGA_INFINITY_VERSION` the plugin uses `26-1` | `24-2`, `25-1`, `26-1` | `26-1` reads; `24-2` and `25-1` read as files only |
| Pega Infinity | Read it yourself: the Studio header through the browser, or what the user stated. `get-application`'s built-on stack can show a lower number (observed) | 26.1.1 (2026-09-01); 25.1.4 (2026-10-01); 24.2.5 (2026-06-25, the final 24.2 patch); [Pega patch calendar](https://support.pega.com/pega-infinity-patch-calendar) (latest released = newest entry dated on or before today; later entries are planned), dates from search results | Reads on 26.1.1; nothing on 24.2 or 25.1 |

A value not read in this session is `not checked`. Plugin older than the latest stable: say so in one line and update it when the user wants (connection-setup.md); recommend the latest stable release, never advise skipping it. A release marked prerelease on the releases page is not the latest stable. Version 0.1.x is not supported here: it has another name and tool prefix; reinstall (connection-setup.md). Never present a 26.1 observation as true for 24.2 or 25.1.

## Support floors (official, [plugin README](https://github.com/pegasystems/infinity-ai-plugins))
26.1 or later. 25.1.3 or later and 24.2.5 or later after contacting Pega Support: the user's administrator asks Pega Support to enable the plugin's server-side support on that version. Below these: offline analysis only.

## Differences between guide folders (guide pack 0.1.14, observed in the files)
- `methodology-application-tests` and the Application Test rule types: not in `24-2`.
- `Rule-AI-Agent`, `Rule-AI-Tool`, `Rule-Service-MCP`: not in `24-2`.
- `Rule-Obj-CaseType`, `Rule-RuleSet-Branch`, `Rule-RuleSet-Name`, `Rule-RuleSet-Version`: supported list of `24-2` only, although guides exist in the others.
- `methodology-rule-authoring`, `methodology-rule-review`, `rules-rule-test-unit-case`, `rules-rule-declare-decision-table`: the same in all three.
- On every folder: Activity with `pyActivityType=AUTOMATION` is not supported; `Rule-Obj-Class` is create only.
For another pack, read the Supported rule types section of `AGENTS.md` in the version folder under `~/.infinity-rules-mcp/dependencies/`.
