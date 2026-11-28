# Devran plugins and skills: User Guide

Seven independent Claude Code plugins and four claude.ai skills for test engineering, wiki writing, author-voice drafting, AI-driven-development orchestration and production-readiness checks. This guide covers what is in the packages, how to install them, how to move from the earlier names, and what to do when something fails. Each item has its own guide with its use cases; they are listed in section 1.

Independent project: not affiliated with, endorsed by or sponsored by Pegasystems Inc., Tricentis GmbH, Atlassian Pty Ltd, Microsoft Corporation or Anthropic, PBC. Product names are used only to describe compatibility.

## 1. What is in the packages

| Plugin | Version | Command | What it does | Skill ZIP for claude.ai | Item guide |
|---|---|---|---|---|---|
| `casework` | {{version:casework}} | `/casework:casework` | Designs, builds and tests applications on Pega Platform and Pega Infinity through Pega's Infinity Authoring plugin | `{{skill_zip:casework}}` | `casework-user-guide.md` |
| `model-testing` | {{version:model-testing}} | `/model-testing:model-testing` | Works with Tricentis Tosca: failure analysis, TestCases, TCPs and ExecutionLists | `{{skill_zip:model-testing}}` | `model-testing-user-guide.md` |
| `test-port` | {{version:test-port}} | `/test-port:migrate` | Migrates Tosca tests to Playwright Test (TypeScript) and proves each migrated test | none (Claude Code only) | `test-port-user-guide.md` |
| `wiki-pages` | {{version:wiki-pages}} | `/wiki-pages:wiki-pages` | Writes, updates and reviews Confluence and other wiki pages | `{{skill_zip:wiki-pages}}` | `wiki-pages-user-guide.md` |
| `author-voice` | {{version:author-voice}} | `/author-voice:author-voice` | Drafts and reviews posts, articles and replies in your own voice; never publishes | `{{skill_zip:author-voice}}` | `author-voice-user-guide.md` |
| `aidd-orchestrator` | {{version:aidd-orchestrator}} | `/aidd-orchestrator:aidd-orchestrator` | Turns a Claude Code session into an AI-driven-development orchestrator | none (Claude Code only) | `aidd-orchestrator-user-guide.md` |
| `production-readiness` | {{version:production-readiness}} | `/production-readiness:production-readiness` | Scores a project for production readiness across 10 audit domains, with blocker rules and a human Go/No-Go | none (Claude Code only) | `production-readiness-user-guide.md` |

{{#if combined}}
- **Plugins** run in Claude Code (terminal, IDE or the Code tab of Claude Desktop). Two package forms (section 3): the combined `devran-install` installs all seven or the ones you name, and one package per plugin (`<name>-install`) installs just that plugin.
{{/if}}
{{#if skill}}
- **Plugins** run in Claude Code (terminal, IDE or the Code tab of Claude Desktop). One installer, `devran-install`, installs all seven or the ones you name (section 3).
{{/if}}
- **Skill ZIPs** are the same skills without the plugin wrapper, for claude.ai and Claude Desktop chat (section 4). `test-port` has no skill ZIP because its skill runs the plugin's own scripts; `aidd-orchestrator` has none because claude.ai rejects its Claude Code-only settings; `production-readiness` has none because it needs a project and a shell.
- Use one route per skill: the plugin, the uploaded skill, or a local copy. Two routes load the same skill twice and the copies drift apart.

## 2. Before you start
- [ ] Claude Code 2.1.215 or later for the plugins; 2.1.292 or later for `aidd-orchestrator` `[document: Devran repository docs/installation.md]`. Check with `claude --version`.
- [ ] The `claude` command must work in your terminal (PowerShell on Windows), also when you use the desktop app. If it is missing, install Claude Code: https://code.claude.com/docs/en/setup
- [ ] Node.js 22 or later for `test-port` (`node --version`): https://nodejs.org
- [ ] For `casework`: Pega's own Infinity Authoring plugin (`infinity-authoring`), installed and configured by following Pega's instructions. The `casework` guide, section 4, lists the steps and prerequisites.
- [ ] For `model-testing` live work: Claude on the Windows machine where Tosca Commander runs. For `test-port` reading from Tosca: the same machine (the `test-port` guide explains the options).
- [ ] If you have packages with the earlier names, read section 7 first.

## 3. Install the plugins (Claude Code)
{{#if combined}}
**Two ways to get the plugins.** Both use the same installer logic and the same `devran` catalogue.
- **Combined package** `devran-install` (`devran-install.zip`): the seven plugin ZIPs, `SHA256SUMS.txt`, the installers for Mac and Windows, and all guides.
- **One package per plugin** `<name>-install` (`<name>-install.zip`, for example `casework-install.zip`): that plugin's ZIP, `SHA256SUMS.txt`, the same installers, its own guide and its `CHANGELOG.md`.
- The installer installs every plugin whose ZIP lies next to it: seven in the combined package, one in a per-plugin package.
- Installing several per-plugin packages one after the other adds them to the same `devran` catalogue; nothing already installed is removed. Installing the combined package later updates all seven.
- Naming a plugin whose ZIP is not in the folder (for example `bash install.sh wiki-pages` inside `casework-install`) stops with an error and changes nothing.
- Removing is not per plugin: `--uninstall` removes the `devran` marketplace and all its plugins, whichever package installed them.
{{/if}}
{{#if skill}}
Use the `devran-install` package. It contains the seven plugin ZIPs, `SHA256SUMS.txt`, the installers for Mac and Windows, and these guides.
{{/if}}

**All seven plugins**
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in the folder.
- [ ] Restart Claude (or start a new Claude Code session).
- [ ] Check: `claude plugin list` shows each plugin as `<name>@devran` with its version and the Status line enabled; typing `/` offers the commands from section 1.

{{#if combined}}
**One plugin: use its own package.** Open `<name>-install`, then double-click the installer as above (or `bash install.sh`).

**Only some plugins (combined package)**
{{/if}}
{{#if skill}}
**Only some plugins**
{{/if}}
- [ ] Mac, in the folder: `bash install.sh casework wiki-pages`
- [ ] Windows, in PowerShell in the folder: `powershell -ExecutionPolicy Bypass -File install.ps1 casework wiki-pages`
- [ ] Naming plugins adds or updates only those. Devran plugins that are already installed stay as they are.

**What the installer does**
- Checks the SHA-256 of every package it is going to install, against `SHA256SUMS.txt`, before it does anything else. It stops when the file is missing, has no line for a package, or does not match. Do not use a package that fails the check.
- Warns when Node.js 22 is missing, and when plugins with the earlier names are installed (section 7). It never removes anything from them.
- Builds one local marketplace named `devran` in `$HOME/claude-plugins/devran` (Windows: `$HOME\claude-plugins\devran`; the environment variable `DEST` or `-Dest` changes the parent folder). It holds `.claude-plugin/marketplace.json`, the extracted plugins under `plugins/<name>/` and a copy of these guides under `guides/`.
- Keeps the previous `devran` folder until the new one is installed, puts it back if the install fails, and keeps the last two earlier versions as `devran.old-*`.
- Keeps each plugin's saved data across an update (for example the `author-voice` posted log).
- Plugin ids are `<name>@devran`, the same ids that a GitHub install of the Devran repository gives (section 9).
- Running it again is safe: it is the update path.

**casework and Pega's plugin.** `casework` declares a dependency on Pega's `infinity-authoring` plugin, which this package does not contain. If it is not installed, the installer still installs `casework` and prints a note. `claude plugin list` then shows `casework@devran` as failed to load with the error `Dependency "infinity-authoring@Pega" is not installed` `[observation: Claude Code 2.1.326, isolated test install]`. Install and configure Pega's plugin (the `casework` guide, section 4), then restart Claude. The other plugins are not affected.

**Update:** get the new package and run the installer again.

**Remove**
- [ ] Mac: `bash install.sh --uninstall`
- [ ] Windows: `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`
- This removes the `devran` marketplace and all Devran plugins together, and Claude Code deletes their saved data. The files stay in `claude-plugins` as `devran.removed-*` folders until you delete them. Pega's plugin is not touched.
- Files that `aidd-orchestrator`'s setup created in a project (`docs/tasks/`, `.claude/agents/`) stay until you delete them.

**Scope.** The installer installs for the current user (user scope) and, on every run, removes and re-adds the `devran` marketplace. For a team or a project-scope setup (everyone in a repository), do not use this installer: use the GitHub marketplace later (section 9; `docs/installation.md` of the Devran repository, "Team rollout").

**Windows note.** `install-windows.cmd` starts PowerShell with a one-time execution-policy bypass for this script only. If your organisation enforces the policy by group policy, ask IT to allow the script.

## 4. Install the skills (claude.ai and Claude Desktop chat)
The skill ZIPs (`<skill>-v<version>-lts.zip`) come with these guides in the `skills` folder of a distribution build, and every plugin release carries the skill ZIPs of its plugin. Verify the download first: compare `shasum -a 256 <file>` (macOS) or `Get-FileHash <file> -Algorithm SHA256` (Windows) with the line in `SHA256SUMS.txt`.

**Once per account**
- [ ] Turn on code execution: **Settings > Capabilities**, **Code execution and file creation** (in the updated Settings layout: **Create and edit files**).
- [ ] On Team and Enterprise plans an owner turns it on instead: **Organization settings > Plugins & skills**, **Policy** tab, with **Cloud code execution and file creation** and **Skills** enabled.
- [ ] For `author-voice`, also turn on web search, which its platform check uses. Without it, drafts use the built-in facts and say so.

**For each skill ZIP**
- [ ] Open **Plugins**, then **Your plugins**.
- [ ] Click **Add**, then **Upload plugin**.
- [ ] Choose the ZIP. The page shows a preview with the skill name and description.
- [ ] Click **Upload**. The page confirms "<name> is added and ready to use".
- [ ] If the page asks "Replace existing plugin?", replace it only when the existing one is an older version of the same skill.
- [ ] Check that only one skill with this name is listed. Start a new chat.

`[observation: screens seen on claude.ai on 2026-11-21; Anthropic may rename menus]`

**Update:** upload the new ZIP (or use **Upload new version** in the skill's menu). **Remove:** open the skill, then its menu, then **Delete**. Each person uploads to their own account; on Team and Enterprise, sharing needs the sharing toggles under **Organization settings > Plugins & skills > Policy**.

**A skill uploaded under an earlier name is not replaced.** Remove the old one first (section 7).

**Claude Code local copy of a skill ZIP** (instead of the plugin): macOS or Linux `unzip <skill>-v<version>-lts.zip -d ~/.claude/skills/`; Windows (PowerShell) `Expand-Archive <skill>-v<version>-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`; then start a new session and use `/casework`, `/model-testing`, `/wiki-pages` or `/author-voice`. Do not combine any of these with the plugin of the same name.

The Claude API is separate: skills uploaded on claude.ai are not available there.

## 5. Which route
| You use | Route |
|---|---|
{{#if combined}}
| Claude Code (terminal, desktop app Code tab, IDE) | `devran-install` (all seven) or `<name>-install` (one plugin) |
{{/if}}
{{#if skill}}
| Claude Code (terminal, desktop app Code tab, IDE) | `devran-install` plugins |
{{/if}}
| claude.ai or Claude Desktop chat | Skill ZIP, for `casework`, `model-testing`, `wiki-pages` and `author-voice` |
| `test-port`, `aidd-orchestrator` or `production-readiness` | Claude Code plugin only |
| Live Pega work (`casework`) or live Tosca work (`model-testing`) | Claude Code plus the tools of the vendor (Pega's plugin, Tosca MCP/TCShell/TCAPI); chat covers design and pasted material only |

## 6. Start using it
Start every request with the command, so that Claude uses the skill; a plain request may not load it. Add `help` to see what the skill does here, for example `/wiki-pages:wiki-pages help`. A skill copy (uploaded or local) has no plugin prefix: `/casework`, `/model-testing`, `/wiki-pages`, `/author-voice`. The item guides give ten or more copyable prompts each.

## 7. Coming from the earlier names
The earlier private packages used names that carried third-party product names. The plugins were renamed on 2026-11-20 and the version numbers continue. A new name is a different plugin to Claude Code, so installing the new plugin does not replace the old one: with both installed, Claude sees the same skill twice. The `devran-install` installer therefore warns but never removes anything; you remove the old one yourself.

| Earlier plugin (marketplace) | Earlier skill | New plugin | New skill | New command |
|---|---|---|---|---|
| `pega-companion` (`qa-pega`) | `pega` | `casework` | `casework` | `/casework:casework` |
| `tosca-companion` (`qa-tosca`) | `tosca` | `model-testing` | `model-testing` | `/model-testing:model-testing` |
| `tosca-to-playwright` (`qa-migration`) | `migrate` | `test-port` | `migrate` (unchanged) | `/test-port:migrate` |
| none (skill only) | `confluence-content` | `wiki-pages` | `wiki-pages` | `/wiki-pages:wiki-pages` |
| `author-voice-companion` (`qa-author-voice`) | `author-voice` | `author-voice` | `author-voice` (unchanged) | `/author-voice:author-voice` |
| none (skill only) | `aidd-orchestrator` | `aidd-orchestrator` | `aidd-orchestrator` (unchanged) | `/aidd-orchestrator:aidd-orchestrator` |

Also remove, if present. The installer warns only about the four earlier plugin ids in the table above; it does not detect the items below, so check for them yourself (`claude plugin list`, `claude plugin marketplace list`, `~/.claude/skills/`):
- `pega-design`, `pega-development` and `pega-quality`, the skills that the `pega` skill replaced;
- the `confluence-content-*` skills (creator, reviewer, orchestrator);
- `author-voice` 1.4.0 and any other LinkedIn or writing-style skill: two voice skills give mixed rules;
- the combined `qa-companions` package, which the per-plugin packages replaced.

**Claude Code plugins**
- [ ] List what is installed: `claude plugin list`, and the marketplaces: `claude plugin marketplace list`. Note every earlier `qa-*` marketplace.
- [ ] If you use `author-voice-companion`, copy the data you want to keep first. Its posted log and same-day platform-check notes are in `~/.claude/plugins/data/<id>/`, where `<id>` is the plugin identifier with every character other than letters, digits, `_` and `-` replaced by `-`. The new plugin has another identifier, so nothing is carried over, and Claude Code deletes the old data folder when you uninstall the old plugin.
- [ ] Remove each old plugin, either with the old package's installer, in its install folder (`pega-companion-install`, `tosca-companion-install`, `tosca-to-playwright-install`, `author-voice-companion-install`): Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`; or by hand: `claude plugin uninstall <old-plugin>@<old-marketplace>` followed by `claude plugin marketplace remove <old-marketplace>` (add `--scope project` or `--scope local` for an installation at those scopes).
{{#if combined}}
- [ ] Install the new plugins with `devran-install` or the per-plugin packages (section 3), restart Claude, and check that `claude plugin list` shows only `<name>@devran` for these plugins.
{{/if}}
{{#if skill}}
- [ ] Install the new plugins with `devran-install` (section 3), restart Claude, and check that `claude plugin list` shows only `<name>@devran` for these plugins.
{{/if}}
- [ ] If a repository enables the old plugins in its `.claude/settings.json`, replace the old keys in `enabledPlugins` and the old marketplace in `extraKnownMarketplaces`; each contributor then installs the new plugins once per clone.

**Uploaded skills (claude.ai, Claude Desktop)**
- [ ] A skill uploaded under the old name is not replaced. In **Plugins > Your plugins**, open the old skill (`pega`, `tosca`, `confluence-content`), open its menu and choose **Delete**.
- [ ] Upload the new ZIP (section 4) and check that only one skill for the task is listed.
- [ ] `author-voice` kept its name: uploading the new ZIP asks "Replace existing plugin?"; replace the older version and check that only one `author-voice` skill is listed.

**Local skill copies**
- [ ] If you extracted an earlier skill ZIP into `~/.claude/skills/` or a project's `.claude/skills/`, delete the old folder (`pega/`, `tosca/`, `confluence-content/`, and for `aidd-orchestrator` the earlier skill folder before you install the plugin), then install the new plugin or extract the new skill ZIP. Use one route.

**What changes when you use the new commands**
- The command prefix is the plugin name: `/casework:casework` replaces `/pega-companion:pega`, `/model-testing:model-testing` replaces `/tosca-companion:tosca`, `/test-port:migrate` replaces `/tosca-to-playwright:migrate`, `/author-voice:author-voice` replaces `/author-voice-companion:author-voice`.
- A skill that you start without the plugin prefix (an uploaded or local copy) is `/casework`, `/model-testing` or `/wiki-pages`.
- The behaviour of the skills did not change in the rename. `guides/CHANGELOG.md` lists what changed per plugin.

**test-port: projects generated earlier.** `test-port` writes its own name into the `Generated by` / `Created by` header comment of every generated file (and the `.gitignore` marker comment), where earlier versions wrote `tosca-to-playwright`. Regenerating a project that an earlier version (1.0.0 or 1.0.1) proved rewrites that header in every generated file. The proof hash changes, so levels L3 to L5 reopen and must be proven again, and files you edited receive `.t2p-new` copies. Projects that you do not regenerate are not affected. The `test-port` guide, section 14, has the details.

**Check the result**
- `claude plugin list` shows no plugin with an earlier name.
- `claude plugin marketplace list` shows `devran` and no earlier `qa-*` marketplace.
- Uploaded skills: the skills page shows each skill once.
- Start one request with each new command. If a command is missing, see section 8.

## 8. Troubleshooting
**A command is missing.** You installed a plugin but `/<plugin>:<skill>` does not appear.
- Run `claude plugin list`: the plugin must be listed as `<plugin>@devran` with a Status line that shows it enabled. If it is not listed, run the installer again.
- Open `/plugin` in a session and read the Errors tab: each entry names the cause.
- If you installed during this session, run `/reload-plugins` or start a new session.
- `/plugin` is a command inside a Claude Code session. At a shell prompt use `claude plugin ...`. If the shell reports `claude: command not found`, the cause is Claude Code's installation or `PATH`, not the plugin.

**casework does not load.** `Dependency "infinity-authoring@Pega" is not installed`: install and configure Pega's plugin (the `casework` guide, section 4), run `/reload-plugins` or restart Claude, and check `claude plugin list`. Design advice and analysis of pasted rules, logs or results work without the plugin when the skill is used as a skill copy; live authoring and test runs need it. Connection problems: the `casework` guide, sections 4 and 6.

**The installer stops.**
- `SHA-256 mismatch for <file>`: the file is damaged or changed. Do not install it. Get the package again and compare; a different value for a complete download of the same release is a security concern, so do not use the file.
- `SHA256SUMS.txt is missing next to the zips` or `has no line for <file>`: use the complete install folder. `NO_CHECKSUM=1` (Windows: `-NoChecksum`) skips the check, only for zips you built yourself.
- `Claude Code not found` or `The 'claude' command was not found`: install Claude Code (https://code.claude.com/docs/en/setup) and open a new terminal.
{{#if combined}}
- `No <name> zip found next to this script` or `No plugin zip ... found`: the ZIP of that plugin is not in this folder. Use the complete package of the plugin, or the combined package.
{{/if}}
- `Unknown plugin`: the names are `casework`, `model-testing`, `test-port`, `wiki-pages`, `author-voice`, `aidd-orchestrator`.
- `The install failed.`: the installer puts the previous version back and says so. Close other Claude Code sessions and run it again.
- Windows, "running scripts is disabled": use `install-windows.cmd`, which starts PowerShell with a one-time bypass for this script only.

**A skill answers twice or with mixed rules.** The same skill is installed twice (plugin and uploaded or local copy), or an earlier skill with another name is still installed. Run `claude plugin list`, list `~/.claude/skills/` and the project's `.claude/skills/`, and open **Plugins > Your plugins** on claude.ai. Keep one route per skill (section 7).

**A skill ZIP upload fails or the skill is greyed out.** Skills need code execution: turn it on (section 4). The ZIP must contain the skill folder with `SKILL.md`; do not repack the ZIPs. `aidd-orchestrator` and `test-port` cannot be uploaded.

**aidd-orchestrator does not start by itself.** It runs only when you start it: `/aidd-orchestrator:aidd-orchestrator setup` or `/aidd-orchestrator:aidd-orchestrator <task>`. After its setup creates `.claude/agents/`, restart the session when the skill asks.

**Blocked by your organization.** Messages such as `Marketplace "devran" is not in the allowed marketplace list` mean that your administrator restricts marketplace sources in managed settings. Ask the administrator to allow the marketplace, or to deliver the plugins through managed settings.

## 9. The GitHub repository
The Devran GitHub repository (https://github.com/devran-ai/skills) is private for now. The same plugin ids can be installed from it (`claude plugin marketplace add devran-ai/skills`, then `claude plugin install <name>@devran`); a private repository needs git credentials on your machine. The marketplace name is `devran` in both routes, so do not keep both: remove the local one first (`bash install.sh --uninstall`), then add the GitHub marketplace. The install from GitHub was run for all six plugins on 2026-11-21 `[document: Devran repository docs/compatibility.md]`; the repository's own docs/installation.md has the steps and the team rollout.

## 10. Support and licence
Each plugin and skill is on an LTS line, supported for 12 months from its release date (`casework`, `model-testing`, `wiki-pages` and `test-port` from 2026-11-17; `author-voice` from 2026-11-18; `aidd-orchestrator` from 2026-11-19). Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt. Issues: open one in the Devran skills repository once you have access (https://github.com/devran-ai/skills), with the command, its output and no client data.

Apache License 2.0 (`LICENSE.txt` and `NOTICE.txt` in every plugin). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable.
