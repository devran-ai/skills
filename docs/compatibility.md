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

## Install from the GitHub marketplace

End-to-end distribution test, run on 2026-11-21 while the repository was still private:

- **Setup.**
  - Every run started from an empty `CLAUDE_CONFIG_DIR`.
  - Each run did `claude plugin marketplace add devran-ai/skills` and then `claude plugin install <plugin>@devran` for all six plugins.
  - Each installed tree was compared with the release ZIP using `scripts/manifest.mjs --compare`, with `.in_use` excluded.
  - A private repository needs HTTPS git credentials. The runs used a per-process git credential helper (`gh auth git-credential`), and the job token on Windows.
- **Version under test.** The tags of `aidd-orchestrator` 1.0.1, `author-voice` 2.0.3, `casework` 1.0.7, `model-testing` 1.0.5, `test-port` 1.0.3 and `wiki-pages` 1.0.1, all on commit `135400b`. On macOS the ZIPs were the draft release assets, checked against their `SHA256SUMS.txt`. On Windows the ZIPs were built in the job.

| Check | Client and OS | Result |
|---|---|---|
| Install all six from GitHub | 2.1.326, macOS | 6/6 identical to the ZIPs; `gitCommitSha` is the tag commit |
| Install all six from GitHub | 2.1.215 (oldest supported), macOS | 6/6 identical to the ZIPs; `gitCommitSha` is the tag commit |
| Install all six from GitHub | 2.1.326, Windows (GitHub-hosted runner) | 6/6 identical to the ZIPs; `gitCommitSha` is the tag commit |
| Update | 2.1.326, macOS | A throwaway catalog branch pointed `wiki-pages` at a patch branch (`1.0.2-e2e.1`). `plugin marketplace update` plus `plugin update` moved the install from 1.0.1 to 1.0.2-e2e.1 at the patch commit. |
| Rollback through a pull request | 2.1.326, macOS | A PR into the throwaway catalog branch restored the `ref`. After the merge, `plugin update` moved the install back to 1.0.1 at the tag commit. |
| Snapshot pin | 2.1.326, macOS | `marketplace add devran-ai/skills#<commit>` recorded that commit as the marketplace `ref` and installed from it. |
| `sha` differs from the commit of the `ref` tag | 2.1.326, macOS | The client installs the commit named by `sha`, without an error. The tag is not checked against it. |

What this means:

- **Catalog `sha`.** A `sha` in the catalog decides what users get. For that reason `catalog-entries` fails when an entry's `sha` is not the commit of its `ref` tag ([packaging.md](packaging.md)).
- **Rollback.** A rollback is a catalog change. Users get it when they run `plugin marketplace update` and then `plugin update`. A downgrade to the older version works this way.

## Installer packages

The installers (`install.sh`, `install.ps1`, the two launchers) were run by hand before they moved into this repository. All runs used the combined or a per-plugin package of the Devran set; none used client data.

| Date | Where | What ran | Result |
|---|---|---|---|
| 2026-11-23 | macOS | The combined package | Installed all six plugins |
| 2026-11-24 | GitHub `windows-latest` runner, Windows PowerShell 5.1, throwaway branch | The combined package; `casework` then `wiki-pages` as per-plugin packages; a missing ZIP; uninstall; `install-windows.cmd` | 13 of 13 checks passed: all six equal to their ZIPs, both per-plugin installs kept, the missing ZIP failed with no change |
| 2026-11-24 | Windows 11 ARM virtual machine, Claude Code 2.1.319 | The combined package over the earlier `qa-*` plugins | The earlier plugins were swapped for all six `devran` plugins |
| 2026-11-26 | Same VM | `casework` 1.0.8 with the Claude desktop app open | Installed, but console windows kept reopening until Windows was restarted. This is why the installer now refuses to run on Windows while a process named `claude` exists. The process name `claude` was confirmed for the desktop app (`Claude.exe`) and for its bundled Claude Code |
| 2026-11-26 | Same GitHub runner type | The close-Claude check: install blocked, uninstall blocked, `-Force`, a normal run, `install-windows.cmd` | 5 of 5 passed |

Since then the `installer` CI job runs the same scenarios on every change, on Linux and Windows. It has no macOS leg: the Linux leg covers `install.sh`, and the macOS run above was by hand ([ci.md](ci.md#what-each-job-proves)); its first runs are not recorded here yet.

## Not covered yet

- **Other operating systems:** Windows and Linux runs of the scenarios (install from GitHub ran on Windows, see above). CI covers install parity and the path budget there, not real use.
- **Clients and surfaces:**
  - the oldest supported client beyond installing (2.1.215 installed all six; no scenario ran on it);
  - Claude Desktop;
  - the Claude API;
  - Team and Enterprise organizations.
- **Public repository:** the marketplace install ran against the private repository with credentials. Running it again without credentials is part of making the repository public.
