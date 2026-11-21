# Compatibility

This page records where each package has actually been run, with one real scenario per surface. A surface counts only after a scenario ran there; "upload accepted" or "install succeeded" alone does not count. Automated checks (install parity, path budget, oldest client) are in [ci.md](ci.md) and are not repeated here.

All scenarios below used synthetic inputs: made-up notes, logs and Tosca data, and a sample Git repository. No client or employer data was used.

## Surfaces and results

Status values: **ran** means one real scenario completed with the expected behaviour. **not run** means it has not been tried on that surface yet.

| Package | Claude Code (plugin) | claude.ai (skill ZIP) |
|---|---|---|
| `casework` 1.0.6 / skill 4.1.4 | ran (live Pega, read-only; see [casework and Pega](#casework-and-pega)) | ran |
| `model-testing` 1.0.4 / skill 2.1.3 | ran | ran |
| `test-port` 1.0.3 | ran | no skill ZIP (plugin only) |
| `wiki-pages` 1.0.0 / skill 1.2.2 | ran | ran |
| `author-voice` 2.0.2 / skill 2.0.2 | ran | ran |
| `aidd-orchestrator` 1.0.1 | ran | no skill ZIP (Claude Code only) |

Claude Desktop and the Claude API were not tried.

## Claude Code

The test environment was:

- Claude Code 2.1.326 on macOS, on a subscription plan.
- Each plugin was loaded from its release ZIP with `claude -p --plugin-dir <plugin>-<version>.zip`. Nothing was installed.
- User settings were not loaded (`--setting-sources project`, `--strict-mcp-config`), so other installed plugins could not answer instead. The one exception is casework (below).
- Only the tools a scenario needs were allowed (`--allowedTools`).
- Run date: 2026-11-21.

| Plugin | Scenario | Observed |
|---|---|---|
| `wiki-pages` | How-to page from short team-lead notes | Dutch page by default. Every statement traced to the notes. Missing facts marked as `[OPEN-xx]` items. Reviewer handover included. Nothing published. |
| `author-voice` | LinkedIn post from a topic only | Did not invent the missing lessons. Returned a draft skeleton and five questions. The lint and the web platform check were not run, because those tools were not allowed in the run. |
| `model-testing` | Explain a failed Tosca Commander execution from a pasted log | Observation, ranked hypotheses, a "not verified" list and the first check to make. |
| `test-port` | Environment check, inventory and analysis of an extracted Tosca snapshot (route R2, no Tosca and no Pega on the machine) | Journey table. Inventory: 6 TestCases, 5 to move and 1 manual to keep. Construct coverage. Analysis written under `./migration`. Stopped before the plan step as asked. |
| `aidd-orchestrator` | Fix a failing test in a small sample repository | Routed as R0. Fixed on a task branch, committed and not pushed. The report followed the skill's format. Re-running the test on that branch gave 1 pass, 0 fail. |

## claude.ai

The test environment was:

- claude.ai in the browser, on an individual Max plan.
- Each skill ZIP was uploaded through Plugins, then Add, then Upload plugin ([installation.md](installation.md#claudeai-and-claude-desktop)). Each upload reported "<name> is added and ready to use".
- One new chat per skill, with the skill named in the message.
- Run date: 2026-11-21.

| Skill ZIP | Scenario | Observed |
|---|---|---|
| `wiki-pages-v1.2.2-lts.zip` | The same how-to page | Read its reference files. Dutch page with five `[OPEN-xx]` items and the reviewer handover. |
| `model-testing-v2.1.3-lts.zip` | The same Tosca log | Read its offline-diagnosis reference. Hypotheses with confidence, and checks in order. |
| `casework-v4.1.4-lts.zip` | Design a loan-application case type without a live Pega connection | Read its design references. Stages, steps, one approval step and data fields. Listed what to check in the live application. |
| `author-voice-v2.0.2-lts.zip` | LinkedIn post from given lessons | Ran its lint (0 errors) and the web platform check. Claims-to-source table. Nothing published. |

Observed on this surface:

- **Replacing a skill.** Uploading a skill whose name is already in the account asks "Replace existing plugin?".
- **Answer language.** The chat followed the account's own language preferences rather than the language of the message.

## casework and Pega

`casework` depends on Pega's `infinity-authoring` plugin and a reachable Pega instance. Its offline behaviour was checked in Claude Code with the Pega connection down: the skill named the failed connection, made no Pega call, changed nothing and gave one next step. The live scenario ran on 2026-11-21 in an interactive Claude Code 2.1.326 session on macOS, with the plugin ZIP loaded through `--plugin-dir` next to Pega's installed `infinity-authoring` 0.2.2. The test instance was a Pega Infinity training lab instance, Constellation-based.

- **Sign-in.** The sign-in to Pega is a browser OAuth flow (`/mcp`, then Infinity Authoring, then Authenticate). A non-interactive `claude -p` run cannot do it and reports the server as not connected.
- **Scenario.** A read-only target check, then the application name, the version and the case types.
- **Observed.**
  - Two read calls, `get-application` and `list-casetypes`.
  - It reported the application, its version, the branch and the one case type.
  - It stated that the host was not checked, because no host was named.
  - It treated the application description as data.
  - It created, changed and deleted nothing.
- **Precondition found during the test.** An incomplete `npx` cache entry for `@pega/infinity-authoring-plugin` stopped the Pega server from starting, and Claude Code reported only "Connection closed". Moving that cache entry aside fixed it; see [troubleshooting.md](troubleshooting.md#casework-cannot-reach-pega).

## Not covered yet

- **Other operating systems:** Windows and Linux runs of the scenarios. CI covers install parity and the path budget there, not real use.
- **Clients and surfaces:**
  - the oldest supported Claude Code client;
  - Claude Desktop;
  - the Claude API;
  - Team and Enterprise organizations.
- **Marketplace install from GitHub:** this is part of the end-to-end distribution test.
