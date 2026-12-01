# Troubleshooting

Problems with installing and starting the Devran plugins and skills, with the check and the fix for each. For installation steps, see [installation.md](installation.md). Claude Code's own list of plugin error messages is at https://code.claude.com/docs/en/plugins/troubleshooting.md; messages quoted below come from it unless marked as observed in this repository.

> **Status: in preparation.** No release exists yet, so none of these fixes has been used against a released package. Where Claude Code's behaviour is not yet verified for this repository, the text says so.

## Contents

- [A command is missing](#a-command-is-missing)
- [The plugin is not found in the marketplace](#the-plugin-is-not-found-in-the-marketplace)
- [The marketplace cannot be added](#the-marketplace-cannot-be-added)
- [Stale plugin cache or an update that changes nothing](#stale-plugin-cache-or-an-update-that-changes-nothing)
- [casework does not load](#casework-does-not-load)
- [casework cannot reach Pega](#casework-cannot-reach-pega)
- [Windows long paths](#windows-long-paths)
- [Checksum mismatch](#checksum-mismatch)
- [A skill ZIP upload fails or the skill is greyed out](#a-skill-zip-upload-fails-or-the-skill-is-greyed-out)
- [A skill answers twice or with mixed rules](#a-skill-answers-twice-or-with-mixed-rules)
- [aidd-orchestrator does not start by itself](#aidd-orchestrator-does-not-start-by-itself)
- [Blocked by your organization](#blocked-by-your-organization)

## A command is missing

You installed a plugin but `/<plugin>:<skill>` does not appear, or Claude Code replies that the command is unknown.

1. Run `claude plugin list` in your shell. The plugin must be listed as `<plugin>@devran`, with a Status line that shows it enabled. If it is not listed, install it ([installation.md](installation.md#install-from-the-marketplace)).
2. Open `/plugin` in a session and read the Errors tab. Each entry names the cause.
3. If you installed or enabled the plugin during this session, run `/reload-plugins` or start a new session.
4. Type `/` and look for the command in the form `/<plugin>:<skill>`: `/casework:casework`, `/model-testing:model-testing`, `/test-port:migrate`, `/wiki-pages:wiki-pages`, `/author-voice:author-voice`, `/aidd-orchestrator:aidd-orchestrator`.
5. If you copied only a skill (local copy or upload), the command has no plugin prefix: `/casework`, `/model-testing`, `/wiki-pages`, `/author-voice`.

`/plugin` is a command inside a Claude Code session. At a shell prompt it fails with `no such file or directory` (zsh, bash) or `is not recognized` (PowerShell). Start `claude` first, or use `claude plugin ...` in the shell. If the shell reports `claude: command not found`, the cause is Claude Code's installation or `PATH`, not the plugin.

A plugin that your repository enables in `.claude/settings.json` does not load until it is installed on your machine. The Errors tab then shows a line ending in `isn't installed here`. Run `claude plugin install <plugin>@devran --scope project`, then `/reload-plugins`.

## The plugin is not found in the marketplace

`Plugin "<name>" not found in marketplace "devran"` means the plugin is not in your local copy of the catalog, the name is wrong or the marketplace is not added.

1. Check the name against the list in the [README](../README.md#packages).
2. Run `claude plugin marketplace list`. If `devran` is missing, run `claude plugin marketplace add devran-ai/skills`.
3. Run `claude plugin marketplace update devran`, then install again.
4. If the install fails while it fetches the plugin, the catalog entry points to a release tag (`<plugin>--v<version>`) that exists only after the tag is pushed ([packaging.md](packaging.md)). The error then reads `Remote branch <plugin>--v<version> not found in upstream origin`. A draft release is not needed: the tag alone is enough (checked 2026-12-01: `model-testing` installed without a release, and `production-readiness` failed this way until its tag was pushed, then installed).

## The marketplace cannot be added

`Failed to clone marketplace repository` with an authentication line means git could not read the repository without a prompt. Claude Code turns off git's prompts and runs SSH in batch mode. While the repository is private:

1. Confirm that you can read it: `git ls-remote https://github.com/devran-ai/skills.git` in a terminal.
2. For HTTPS, run `gh auth login` and `gh auth setup-git`.
3. For SSH, run `ssh -T git@github.com` once so that the host is in `known_hosts`, and use a key that needs no passphrase prompt.
4. Retry the add.

On Windows, `Command 'git' not found or is in an unsafe location` means Git for Windows is missing from `PATH`. Install it, open a new terminal and retry.

## Stale plugin cache or an update that changes nothing

Claude Code copies each installed plugin version into `~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/` (the plugins folder is elsewhere if `CLAUDE_CODE_PLUGIN_CACHE_DIR` is set). For this marketplace that is `~/.claude/plugins/cache/devran/<plugin>/<version>/`.

If `claude plugin update <plugin>@devran` prints that the plugin is already at the latest version, the plugin's version is unchanged. Claude Code detects an update by the version in the plugin's `plugin.json`, so a newer release with the same version string does not update. Releases of this repository always carry a new version, so check which version you have with `claude plugin list` and compare it with the release.

To reinstall from a clean state:

1. Uninstall the plugin: `claude plugin uninstall <plugin>@devran`. Use `--keep-data` if you want to keep its data folder.
2. Install it again: `claude plugin install <plugin>@devran`.
3. Run `/reload-plugins`, or start a new session.

If the cache folder of a plugin is missing while its install record still exists, the Errors tab shows `Plugin "<name>" not cached at <path>`; `claude plugin install <plugin>@devran` downloads the plugin again. Deleting `~/.claude/plugins/cache/devran/<plugin>/` by hand is the situation that message describes, but this repository has not verified that deleting the folder is a safe way to force a refresh. Prefer the uninstall and install steps above. Close other Claude Code sessions first, because another process that uses the folder can make an install fail with `Could not move the new copy of this plugin version`.

## casework does not load

`casework` depends on Pega's `infinity-authoring` plugin, which this repository does not redistribute. Without it, `claude plugin list` shows `casework` as failed to load with the error `Dependency "infinity-authoring@Pega" is not installed`. This is what this repository's install-parity check observed ([packaging.md](packaging.md)).

1. Install `infinity-authoring` from Pega's marketplace, following Pega's instructions.
2. Run `/reload-plugins`, or restart Claude.
3. Run `claude plugin list` and confirm that `casework@devran` is enabled.

Design advice and analysis of pasted rules, logs or results work without the plugin as a skill; live authoring and test runs need it. Setting up the connection to a Pega environment is described in the skill: start `/casework setup` (skill copy) or `/casework:casework setup` (plugin).

## casework cannot reach Pega

The Infinity Authoring tools are missing, and Claude Code reports the server as "Connection closed" or as "Skipping connection (recent failure cached ...)". These steps were observed on macOS with `infinity-authoring` 0.2.2 ([compatibility.md](compatibility.md#casework-and-pega)).

1. Sign in. The Pega sign-in is a browser flow: in an interactive session run `/mcp`, choose Infinity Authoring, then Authenticate, and check that the browser opens your own Pega host. A non-interactive `claude -p` run cannot sign in.
2. Check that the server can start: `npx -y --package=@pega/infinity-authoring-plugin@<version> infinity-authoring-plugin --help` must print the command list. `infinity-authoring-plugin: command not found` means the `npx` cache entry for that version is incomplete. Move that entry out of `~/.npm/_npx/` (the folder whose `package.json` names the package and version), then run the command again so `npx` downloads it fresh.
3. A failed connection is cached for about 15 minutes. After a fix, run `/reload-plugins` or restart Claude Code so it tries again.
4. Wrong host or port conflicts: run `/casework:casework setup`.

## Windows long paths

Symptom: files are missing from a clone or an install on Windows.

1. Run `git config --global core.longpaths true`.
2. Remove the plugin (`claude plugin uninstall <plugin>@devran`) and install it again.

CI checks that the install paths of all plugins stay below 260 characters, with a 40-character margin, for user names of up to 20 characters. A longer user name is not covered ([ci.md](ci.md)).

On Windows, if `claude plugin uninstall` reports success but the plugin is still listed, run the same uninstall command again with the same `--scope` from the same folder (Claude Code documentation).

## Checksum mismatch

If the checksum of a ZIP does not equal its line in `SHA256SUMS.txt` ([installation.md](installation.md#verify-a-download)):

1. Do not install or upload the file.
2. Download the file and `SHA256SUMS.txt` again from the same release page. Make sure that the file is complete and that you compare the right file name.
3. Check again. A different value for a complete download of the same release asset is a security concern: do not use the file and report it as described in [SECURITY.md](../SECURITY.md).

## A skill ZIP upload fails or the skill is greyed out

- Skills require code execution. Without it, skills appear greyed out. Turn on "Code execution and file creation" (Settings > Capabilities; "Create and edit files" in the updated Settings layout). On Team and Enterprise, an owner enables code execution and skills in Organization settings > Plugins & skills, Policy tab (Anthropic Help Center article "Use skills in Claude", checked 2026-11-20).
- The ZIP must contain the skill folder, the folder name must match the skill name, and `SKILL.md` is required. The ZIPs of this repository meet this layout ([packaging.md](packaging.md)); do not repack them.
- `aidd-orchestrator` cannot be uploaded: claude.ai rejects its Claude Code-only settings. Install it as a plugin in Claude Code.
- `test-port` has no skill ZIP.

## A skill answers twice or with mixed rules

The same skill is installed twice (for example as a plugin and as an uploaded or local skill copy), or an earlier skill with another name is still installed.

1. Run `claude plugin list` and list the skills in `~/.claude/skills/` and the project's `.claude/skills/`.
2. For uploaded skills, open Plugins > Your plugins and check that each skill is listed once.
3. Keep one route per skill and remove the rest. For earlier names, see [migration.md](migration.md).

Claude Code loads a plugin skill and a skill from a skills folder side by side, because plugin skills are namespaced as `/<plugin>:<skill>`.

## aidd-orchestrator does not start by itself

The skill sets `disable-model-invocation: true`: it runs only when you start it, with `/aidd-orchestrator:aidd-orchestrator setup` or `/aidd-orchestrator:aidd-orchestrator <task>`. After its setup creates `.claude/agents/`, restart the session when the skill asks you to. It needs Claude Code 2.1.292 or later to set the model and effort of each subagent call.

## Blocked by your organization

Messages such as `Marketplace source '<source>' is blocked by enterprise policy` or `Marketplace "devran" is not in the allowed marketplace list` mean that your administrator restricts marketplace sources in managed settings. Ask the administrator to allow `devran-ai/skills` (the `strictKnownMarketplaces` allowlist), or to deliver the marketplace and plugins through managed settings ([installation.md](installation.md#team-rollout)). A plugin folder loaded with `--plugin-dir` can be blocked by the managed setting `disableSideloadFlags`.
