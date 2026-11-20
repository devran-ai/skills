# Target check

Part of the casework skill. A light check for live work: gather the best available evidence of which environment the tools reach before the first write. No check here proves which server this session uses; say what the evidence is. A conceptual question or the analysis of files the user provides needs no connection and no sign-in.

## When to check
- Once, before the first write or test run of a task. Reads can start at once.
- Again only after a call that moves the target (`switch-application-context`, `set-application-alias`, `clear-application-alias`), a config edit or an instance switch.
- Do not re-read what has not changed in this session.
- The first Pega call without a token may open a browser sign-in (observed in the server's defaults, not run). Do not start that during research; `list-skills` and `get-skill` read local guides and do not prove a connection.

## What to check
1. The tools loaded in this session: `Infinity Authoring` with the plugin (prefix `mcp__plugin_infinity-authoring_Infinity_Authoring__`), or `pega-infinity-authoring` on Pega's Java-only route.
2. `get-application` without arguments: application, version, built-on stack, branch preferences. The active branch in the preferences is not automatically the branch of the work.
3. If the user named a host, or the work follows an instance switch, and a shell with Node.js is available: run `node "${CLAUDE_SKILL_DIR}/scripts/check_effective_config.mjs" --base-url <url>`. It prints match or no match per source and no secret value (connection-setup.md §How the configuration reaches the server).
4. Versions you need for correctness (guide folder against system version, rule types per folder): read them yourself through the tools, the script or the browser (versions.md). Do not ask the user for production levels or system versions. A value you cannot read is `not checked`, not a blocker.

Write only to the environment the user means; a write to another one is never an acceptable result. When the evidence agrees, continue and name it in the target line (for example "host per config and latest server start"). When it points to another target than the one the user named, that is the next thing to resolve: say what you found and where, fix the configuration and reload (connection-setup.md §Switch to another instance) or let the user name the right target, then write. A similar host is another host. If the user named no host, work on what the tools reach and show it in the target line of each result (work-and-results.md §Change or test result).

## Errors are results
- 401 or 403 = no access (not "unsupported", not "empty"). Never try another route, endpoint or identity. A 401 can also mean the service package does not use OAuth. A guide may say to continue on a specific 403 (for example `D_pzAutoTestCriterias` in `methodology-application-tests`): follow that guide for that page only.
- 404 on a data page = not available in this application or ruleset context; report it, or search if the guide says so.
- Connection refused or timeout = `unknown`, with the network cause. A tool or feature missing on a version = unsupported. Report each as found.
- Never read tokens or client secrets to find any of these.
