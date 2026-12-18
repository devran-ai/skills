# Installation

This guide covers every way to install the Devran plugins and skills: from the marketplace, as a team rollout, with an installer package, from a release ZIP, and as a skill ZIP upload. For prerequisites, see [Requirements](../README.md#requirements) in the README. If something fails, see [troubleshooting.md](troubleshooting.md). If you used an earlier private distribution, read [migration.md](migration.md) first.

> **Status.** `casework` and `aidd-orchestrator` have published releases (2026-12-18); the other plugins have release drafts only. The repository is public at the time of writing and can be switched to private. A draft built while the repository is private is marked not attested and is never published ([maintenance.md](maintenance.md)). The marketplace route was run for all six plugins on 2026-11-21, with git credentials ([compatibility.md](compatibility.md#install-from-the-github-marketplace)). The installer packages are checked on every pull request by the `installer` CI job ([ci.md](ci.md)). Where a mechanism is not yet verified for this repository, the text says so.

Use one route per plugin. If the same skill is installed twice (for example as a plugin and as an uploaded or local skill ZIP), both copies answer the same requests and drift apart.

## Contents

- [Which route to use](#which-route-to-use)
- [Install from the marketplace](#install-from-the-marketplace)
- [Team rollout](#team-rollout)
- [Installer packages](#installer-packages)
- [Install from a plugin ZIP, and offline use](#install-from-a-plugin-zip-and-offline-use)
- [Install a skill ZIP](#install-a-skill-zip)
- [Verify a download](#verify-a-download)
- [Windows long paths](#windows-long-paths)
- [Updates](#updates)
- [Uninstall](#uninstall)

## Which route to use

| You use | Route |
|---|---|
| Claude Code (terminal, desktop app, IDE) | [Marketplace](#install-from-the-marketplace); for a team, [team rollout](#team-rollout) |
| Claude Code, one machine, no `/plugin` commands wanted (double-click or one command) | [Installer packages](#installer-packages) |
| Claude Code without access to GitHub | [Installer packages](#installer-packages), or [Plugin ZIP, and offline use](#install-from-a-plugin-zip-and-offline-use) |
| claude.ai or Claude Desktop chat | [Skill ZIP](#install-a-skill-zip), for `casework`, `model-testing`, `wiki-pages` and `author-voice` |
| `aidd-orchestrator` | Claude Code only: marketplace or plugin ZIP. It has no skill ZIP |
| `test-port` | Claude Code only: marketplace or plugin ZIP. It has no skill ZIP |

## Install from the marketplace

Requires Claude Code 2.1.215 or later (2.1.292 or later for `aidd-orchestrator`). See [README](../README.md#requirements).

1. Add the marketplace once. In a Claude Code session: `/plugin marketplace add devran-ai/skills`. From your shell: `claude plugin marketplace add devran-ai/skills`.
2. Install a plugin from your shell: `claude plugin install <plugin>@devran`, for example `claude plugin install model-testing@devran`. In a session, `/plugin install <plugin>@devran` opens the plugin's details so that you can choose a scope.
3. Load the plugin: run `/reload-plugins` in an open session, or start a new session.
4. Check the result: `claude plugin list` shows the plugin with a Status line that shows it enabled. Typing `/` in a session lists its skills as `/<plugin>:<skill>`.

Plugin names: `casework`, `model-testing`, `test-port`, `wiki-pages`, `author-voice`, `aidd-orchestrator`, `production-readiness`. Its catalog tag `production-readiness--v1.0.0` was pushed on 2026-12-01, and the marketplace install was checked after that. The start command of each is in [Usage](../README.md#usage).

Scope. `claude plugin install` installs for you, in every project, by default (user scope). Add `--scope project` to enable the plugin for everyone who works in a repository (it writes to `.claude/settings.json`), or `--scope local` for yourself in one repository only.

Pinning. The catalog entries point to release tags. To pin the marketplace itself to a tag or branch, Claude Code accepts a `#ref` suffix on a GitHub source, for example `devran-ai/skills#<ref>`.

Private repository (only when the repository is private; a public one needs no credentials). While it is private, Claude Code clones it with the git credentials already on your machine and never prompts. For HTTPS, `gh auth login` and `gh auth setup-git` provide them. For SSH, the host must already be in `known_hosts` and the key must work without a passphrase prompt. A `GITHUB_TOKEN` variable alone does not authenticate the background update check: it counts only through a git credential helper such as the one `gh` installs ([Claude Code docs](https://code.claude.com/docs/en/discover-plugins), read 2026-12-01).

### From Windows PowerShell

The marketplace route needs no release asset: the catalog entries are git references, so a draft or missing release does not matter. While the repository is private it also needs access to it (a GitHub account that can read `devran-ai/skills`) and a plugin whose catalog tag exists on the remote (all seven do). Checked 2026-12-01 on macOS, by a clean add and install into an empty configuration directory; not run on Windows.

1. Prerequisites, once: Claude Code 2.1.215 or later, [Git for Windows](https://git-scm.com/download/win) on `PATH` (open a new terminal after installing it), and `git config --global core.longpaths true`.
2. Give git a credential: `gh auth login`, then `gh auth setup-git`. Check with `git ls-remote https://github.com/devran-ai/skills.git`, which must list refs without a prompt.
3. Remove an earlier `tosca` or `tosca-companion` plugin or skill first ([migration.md](migration.md)): a new name does not replace it, and both would answer the same requests.
4. Add the catalog and install:

```powershell
claude plugin marketplace add devran-ai/skills
claude plugin install model-testing@devran
```

5. Run `/reload-plugins` in an open session, or start a new one, then check with `claude plugin list`: it must show `model-testing@devran`, its version and `enabled`. Start with `/model-testing:model-testing help`.

If the shorthand `devran-ai/skills` fails, Claude Code tried SSH first and fell back to HTTPS; set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` to skip the SSH attempt, or see [troubleshooting.md](troubleshooting.md#the-marketplace-cannot-be-added). The installer packages remain the route for people without access to the repository.

### casework needs Pega's Infinity Authoring plugin

`casework` declares a dependency on `infinity-authoring` from Pega's own marketplace (marketplace name `Pega`), which this repository does not redistribute. Install `infinity-authoring` first, following Pega's instructions, then install `casework`, and restart Claude. This repository's install-parity check installs `casework` into an empty configuration directory without that plugin. The install succeeds and the installed files match the release ZIP, but Claude Code reports `Dependency "infinity-authoring@Pega" is not installed` and does not load the plugin ([packaging.md](packaging.md)). Whether Claude Code installs the dependency for you when the Pega marketplace is already registered is not yet verified for this repository.

## Team rollout

To make the marketplace and plugins available to everyone who works in a repository, commit them to the repository's `.claude/settings.json`. Both keys are documented by Claude Code (https://code.claude.com/docs/en/plugins/org.md):

```json
{
  "extraKnownMarketplaces": {
    "devran": {
      "source": { "source": "github", "repo": "devran-ai/skills" }
    }
  },
  "enabledPlugins": {
    "model-testing@devran": true,
    "wiki-pages@devran": true
  }
}
```

The key under `extraKnownMarketplaces` is the marketplace's own name (`devran`). Each entry under `enabledPlugins` is `<plugin>@devran`. List only the plugins your team uses.

What this does and does not do, according to the Claude Code documentation:

- `extraKnownMarketplaces` in a repository's settings applies only in a folder the contributor has trusted. In an untrusted folder it is ignored without a message.
- `enabledPlugins` in a repository's settings turns the plugin on but does not install it. Each contributor runs `claude plugin install <plugin>@devran --scope project` once per clone.
- A plugin that is enabled but not installed shows an error ending in `isn't installed here` in the `/plugin` Errors tab until it is installed.

Organization-wide rollout. An administrator can put the same two keys in managed settings. `enabledPlugins` then force-enables the plugins on every machine, and an `autoUpdate` field on the marketplace entry sets the update policy for the fleet. See the Claude Code page above for delivery mechanisms (server-managed settings, MDM, managed settings file) and for the allowlist (`strictKnownMarketplaces`), which must admit `devran-ai/skills` if your organization restricts marketplaces. Pinning the marketplace to a ref inside `extraKnownMarketplaces` is not yet verified for this repository.

`casework` still needs Pega's `infinity-authoring` plugin on each machine (see above).

## Installer packages

An installer package holds the plugin ZIP, installers for macOS and Windows, a README, the guides and a checksum file. It needs the `claude` command and installs for the current user (user scope); for a team or project scope use the [marketplace](#team-rollout).

Packages: `<plugin>-install.zip` for one plugin (a release asset of every plugin release) and `devran-install.zip` for all seven. The combined package is not a release asset; build it from a clone, with Node 22.2 or later and no other dependency:

```bash
node scripts/build-installers.mjs --out dist-install
```

This builds the plugin ZIPs and then every package; `dist-install/` then holds the packages as folders and ZIPs, a `skills/` folder with the skill ZIPs and guides for claude.ai, and a `SHA256SUMS.txt` for the install ZIPs. Layout, sources and checks: [packaging.md](packaging.md#install-packages).

1. [Verify the checksum](#verify-a-download) of the ZIP.
2. Close Claude: the app and every Claude Code session. On Windows the installer refuses to run while a process named `claude` exists (the desktop app and Claude Code both match). `-Force` skips that check; use it only when you are sure nothing is open. On macOS and Linux the installer only warns.
3. Unzip the package.
4. Windows: double-click `install-windows.cmd`. macOS: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh`. From a terminal, plugin names select plugins: `bash install.sh casework wiki-pages` or `powershell -ExecutionPolicy Bypass -File install.ps1 casework wiki-pages`.
5. Restart Claude, then run `claude plugin list`: each plugin shows as `<name>@devran` with its version.

What the installer does:

- Checks the SHA-256 of every ZIP it will install against the package's `SHA256SUMS.txt` before anything else. A missing file, a missing line or a different hash stops it.
- Without plugin names it installs the plugins whose `<name>-<x.y.z>.zip` lies next to it. Named plugins are added to what is installed; the other Devran plugins stay. A named plugin whose ZIP is missing is an error with a non-zero exit, and nothing changes.
- Builds a local marketplace `devran` in `~/claude-plugins/devran` (set `DEST`, or `-Dest` on Windows) and installs `<name>@devran` from it.
- Keeps the previous folder as `devran.old-*` (the last two), puts it back once if the install fails, and then stops. Each plugin's saved data survives an update.
- Warns about plugins under the earlier names (`pega-companion`, `tosca-companion`, `tosca-to-playwright`, `author-voice-companion`) and removes nothing from them ([migration.md](migration.md)).
- `bash install.sh --uninstall` (`-Uninstall` on Windows) removes the `devran` marketplace and all Devran plugins together and keeps the files as `devran.removed-*`. Claude Code deletes the plugins' saved data.

The marketplace name `devran` is the same as in the GitHub route: keep one of the two. `casework` installs without Pega's plugin but cannot load until `infinity-authoring` is installed ([above](#casework-needs-pegas-infinity-authoring-plugin)). The installers run in the `installer` CI job on Windows (PowerShell 5.1) and Linux against an isolated config directory ([ci.md](ci.md)); the Windows refusal while Claude runs is tested there with a stand-in process named `claude`.

## Install from a plugin ZIP, and offline use

Each release will carry one plugin ZIP per plugin (`<plugin>-<version>.zip`) and a `SHA256SUMS.txt` file. Every ZIP has one root folder named after the plugin ([packaging.md](packaging.md)). [Verify the checksum](#verify-a-download) first.

Load a plugin from a folder for one session. Claude Code documents `--plugin-dir` for a plugin directory (https://code.claude.com/docs/en/plugins/cli-reference.md):

1. Extract the ZIP, for example `unzip <plugin>-<version>.zip -d <folder>` (macOS, Linux) or `Expand-Archive <plugin>-<version>.zip -DestinationPath <folder>` (Windows PowerShell).
2. Start Claude Code with the extracted plugin folder: `claude --plugin-dir <folder>/<plugin>`.
3. Run `claude --plugin-dir <folder>/<plugin> plugin list` to see it as `<plugin>@inline` under the session-only plugins.

This loads the plugin for that session only; nothing is installed and nothing updates. The documentation also says that `--plugin-dir` accepts a `.zip` archive; whether it accepts this repository's ZIP layout is not yet verified. `casework` also needs `infinity-authoring` to be installed or loaded.

Claude Code documents a second way to load a plugin folder in every session: place the plugin directory, with its `.claude-plugin/plugin.json`, under `~/.claude/skills/`. That route is not yet verified for this repository's ZIPs, and an administrator can block it.

Machines without access to GitHub. Claude Code documents a seed directory for containers and CI that cannot clone at runtime: build it on a connected machine with `CLAUDE_CODE_PLUGIN_CACHE_DIR=<seed> claude plugin marketplace add devran-ai/skills` and `CLAUDE_CODE_PLUGIN_CACHE_DIR=<seed> claude plugin install <plugin>@devran`, then set `CLAUDE_CODE_PLUGIN_SEED_DIR=<seed>` on the target machine and enable the plugins in `enabledPlugins`. The seed is read-only and has the layout of `~/.claude/plugins`. Using a seed for these plugins is not yet verified for this repository. Because this marketplace's catalog entries point to GitHub, the catalog itself does not work offline.

## Install a skill ZIP

Skill ZIPs exist for `casework`, `model-testing`, `wiki-pages` and `author-voice`, named `<skill>-v<version>-lts.zip`. They hold the skill without the plugin wrapper. `aidd-orchestrator` and `test-port` have no skill ZIP: `aidd-orchestrator` is Claude Code only (claude.ai rejects its Claude Code-only settings), and `test-port` is offered as a plugin only because its skill runs the plugin's own scripts.

[Verify the checksum](#verify-a-download) before you upload.

### claude.ai and Claude Desktop

Steps 1 and 2 follow Anthropic's Help Center article "Use skills in Claude" (checked 2026-11-20). Steps 3 to 7 are the screens observed on claude.ai on 2026-11-21 ([compatibility.md](compatibility.md#claudeai)); the former Customize > Skills link now opens the Plugins page. Anthropic may rename menus.

1. Turn on code execution. On an individual plan: Settings > Capabilities, switch on "Code execution and file creation" (the article says it is called "Create and edit files" in the updated Settings layout).
2. On Team and Enterprise, an owner enables code execution and skills in Organization settings > Plugins & skills, Policy tab.
3. Open Plugins, then Your plugins.
4. Select Add, then Upload plugin.
5. Select the skill ZIP. The page shows a preview with the skill name and description.
6. Select Upload. The page confirms "<name> is added and ready to use". If a skill with the same name is already in your account, it asks "Replace existing plugin?"; replace it only when it is an older version of the same skill.
7. Check that only one skill with this name is listed.

Each person uploads to their own account. Custom skills are not visible to colleagues until shared; sharing needs the sharing toggles under Organization settings > Plugins & skills > Policy on Team and Enterprise.

For `author-voice`, also turn on web search, which the platform check uses. Without it, drafts use the built-in facts and say so.

To update, upload the new ZIP (or use Upload new version in the skill's menu) and check again that only one skill with this name is listed. Delete in the same menu removes a skill. A skill uploaded under a former name is not replaced; remove it first ([migration.md](migration.md)).

### Claude Code, local copy

Claude Code loads personal skills from `~/.claude/skills/<skill>/` (all projects) or the project's `.claude/skills/`. A skill ZIP has the folder `<skill>/` at its root.

1. macOS or Linux: `unzip <skill>-v<version>-lts.zip -d ~/.claude/skills/`. Windows PowerShell: `Expand-Archive <skill>-v<version>-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`.
2. For one project, extract into the project's `.claude/skills/` instead.
3. Start a new session.
4. Start requests with `/<skill>`, for example `/casework help`.

Do not combine this with the plugin of the same name.

### Claude API

The Claude API has its own mechanism for skills. It is not covered by this repository and not yet verified for these skills.

## Verify a download

Every release carries `SHA256SUMS.txt`, one line per asset in the form `<sha256>  <file name>`. A checksum from the same release page protects against a damaged download. It does not protect against a compromised release.

macOS and Linux. Check one file against its line, from the folder that holds both files:

```bash
grep -F " <file>" SHA256SUMS.txt | shasum -a 256 -c -
```

The expected output is `<file>: OK`. To check every file that you downloaded, use `shasum -a 256 -c --ignore-missing SHA256SUMS.txt`.

Windows PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 <file>
```

Compare the `Hash` value with the line for that file in `SHA256SUMS.txt`. Case does not matter.

If the values differ, do not install or upload the file. See [troubleshooting.md](troubleshooting.md#checksum-mismatch).

## Windows long paths

On Windows, run once:

```powershell
git config --global core.longpaths true
```

Without it, git on Windows can drop a long path silently; the CI jobs set it before checkout for this reason. Claude Code fetches plugins from git repositories, so the setting is recommended here; its effect on Claude Code's own clone is not yet verified for this repository. CI measures the install paths of all plugins on a Windows runner and fails when the longest path plus a 40-character margin reaches 260 characters. User names longer than 20 characters are not covered by that measurement ([ci.md](ci.md)).

## Updates

- Auto-update is off by default for third-party marketplaces such as `devran`. For the marketplace, turn it on in `/plugin`, Marketplaces tab, or set `autoUpdate` on its `extraKnownMarketplaces` entry.
- Update one plugin from your shell: `claude plugin update <plugin>@devran`. Then run `/reload-plugins` in an open session, or start a new one.
- `claude plugin marketplace update` without a name refreshes the listing of every marketplace and leaves installed plugins at their current versions (Claude Code documentation).
- Claude Code detects an update by the plugin's version. Each plugin in this repository sets `version` in its `plugin.json`, so an update is offered when a new plugin version is released.
- Plugin ZIP loaded with `--plugin-dir` and skill ZIPs do not update themselves. Download and verify the new release, then repeat the steps. For an uploaded skill, upload the new ZIP.
- Installer package: run the installer of the new package again (close Claude first). It is the update path.

## Uninstall

- Plugin: `claude plugin uninstall <plugin>@devran` (add `--scope project` or `--scope local` if you installed there). This also deletes the plugin's data directory unless you pass `--keep-data`.
- Marketplace: `claude plugin marketplace remove devran`. This uninstalls every plugin installed from it.
- Installer package: `bash install.sh --uninstall` (`-Uninstall` on Windows) from any package folder removes all Devran plugins that an installer installed.
- Skill ZIP in claude.ai: on Plugins > Your plugins, open the skill, then its menu, then Delete.
- Skill ZIP in Claude Code: delete the `<skill>/` folder under `~/.claude/skills/` or the project's `.claude/skills/`.
- `aidd-orchestrator`: files that its setup created in a project (`docs/tasks/`, `.claude/agents/`) stay until you delete them.
