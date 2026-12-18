# Migration from the earlier private distributions

This guide is for people who installed the earlier private packages (plugins and skills distributed through `qa-*` marketplaces and installers, under names that carried third-party product names). The plugins were renamed on 2026-11-20 and are distributed from this repository's `devran` marketplace; version numbers continue. A new name is a different plugin to Claude Code, so installing the new plugin does not replace the old one. Remove the old one first: if both stay, both answer the same requests.

> **Status:** `casework` and `aidd-orchestrator` have published releases; the releases of the other plugins are still drafts (2026-12-18). While the repository is private, installing needs a GitHub account with access to it. Commands come from Claude Code's documentation (https://code.claude.com/docs/en/plugins/install.md and https://code.claude.com/docs/en/plugins/cli-reference.md). This repository has no record of exactly what the earlier installers registered on a machine, so the steps below start by listing what is there instead of assuming names.

## Old and new names

| Earlier plugin | Earlier skill | New plugin | New skill | New command |
|---|---|---|---|---|
| `pega-companion` | `pega` | `casework` | `casework` | `/casework:casework` |
| `tosca-companion` | `tosca` | `model-testing` | `model-testing` | `/model-testing:model-testing` |
| `tosca-to-playwright` | `migrate` | `test-port` | `migrate` (unchanged) | `/test-port:migrate` |
| none (the skill `confluence-content` only) | `confluence-content` | `wiki-pages` | `wiki-pages` | `/wiki-pages:wiki-pages` |
| `author-voice-companion` | `author-voice` | `author-voice` | `author-voice` (unchanged) | `/author-voice:author-voice` |
| none (the skill `aidd-orchestrator` only) | `aidd-orchestrator` | `aidd-orchestrator` | `aidd-orchestrator` (unchanged) | `/aidd-orchestrator:aidd-orchestrator` |

Also remove, if present:

- `pega-design`, `pega-development` and `pega-quality`, the skills that the `pega` skill replaced;
- the `confluence-content-*` skills (creator, reviewer, orchestrator);
- `author-voice` 1.4.0 and any other LinkedIn or writing-style skill: two voice skills give mixed rules;
- the combined `qa-companions` package, which the per-plugin packages replaced.

Skill ZIP names changed in the same way: `casework-v<version>-lts.zip`, `model-testing-v<version>-lts.zip`, `wiki-pages-v<version>-lts.zip`. See [Baseline](baseline.md) for the import history.

## Migrate a Claude Code installation

1. List what is installed: `claude plugin list`.
2. List the registered marketplaces: `claude plugin marketplace list`. Note the name of every earlier `qa-*` marketplace.
3. For `author-voice-companion`, keep the plugin's data if you want its posted log or same-day platform-check notes. The data folder is `~/.claude/plugins/data/<id>/`, where `<id>` is the plugin identifier with every character other than letters, digits, `_` and `-` replaced by `-`. The new plugin has a different identifier, so its data folder is a different folder and nothing is carried over automatically. Copy the files you want to keep before the next step.
4. Uninstall each earlier plugin, using the id that `claude plugin list` printed: `claude plugin uninstall <old-plugin>@<old-marketplace>`. Add `--scope project` or `--scope local` for an installation at those scopes. Claude Code deletes the plugin's data folder on uninstall unless you pass `--keep-data`.
5. Remove each earlier marketplace: `claude plugin marketplace remove <old-marketplace>`. Claude Code uninstalls every plugin installed from it and removes their `enabledPlugins` entries from your settings files.
6. Add the new marketplace and install the plugins you need, as in [installation.md](installation.md#install-from-the-marketplace). `casework` also needs Pega's `infinity-authoring` plugin, as before.
7. Run `/reload-plugins` in an open session, or start a new one.
8. Check: `claude plugin list` shows only `<plugin>@devran` entries for these plugins, each `enabled`, and typing `/` lists the new commands.

### Shared project settings

A repository that enabled the earlier plugins in `.claude/settings.json` still names them. Replace the old keys in `enabledPlugins` and the old marketplace in `extraKnownMarketplaces` with the entries in [installation.md](installation.md#team-rollout), commit the change, and ask each contributor to run `claude plugin install <plugin>@devran --scope project` once per clone.

### aidd-orchestrator

The earlier distribution was a skill only. If you extracted it into `~/.claude/skills/aidd-orchestrator/` or a project's `.claude/skills/`, delete that folder before you install the plugin. Files that the skill's setup created in a project (`docs/tasks/`, `.claude/agents/`) stay and keep working; see the plugin README for how the plugin's agents relate to the project's `.claude/agents/`.

## Migrate an uploaded skill (claude.ai, Claude Desktop)

A skill uploaded under the old name is not replaced by the new one.

1. Open the skills page (Plugins > Your plugins).
2. Remove the skill that has the old name (`pega`, `tosca`, `confluence-content`).
3. Upload the new skill ZIP as in [installation.md](installation.md#claudeai-and-claude-desktop).
4. Check that only one skill for the task is listed.

`author-voice` and `aidd-orchestrator` kept their skill names. Upload the new `author-voice` ZIP over the old one by following the update step in [installation.md](installation.md), and check that only one `author-voice` skill is listed. `aidd-orchestrator` has no skill ZIP; it is Claude Code only.

## Migrate a local skill copy

If you extracted an earlier skill ZIP into `~/.claude/skills/` or a project's `.claude/skills/`, delete the old folder (`pega/`, `tosca/`, `confluence-content/`), then install the new plugin or extract the new skill ZIP. Use one route.

## What changes when you use the new commands

- The command prefix is now the plugin name: for example `/casework:casework` replaces `/pega-companion:pega`, and `/model-testing:model-testing` replaces `/tosca-companion:tosca`.
- A skill that you start without the plugin prefix (a local or uploaded copy) is now `/casework`, `/model-testing` or `/wiki-pages`.
- The behaviour of the skills did not change in the rename. Each plugin's `CHANGELOG.md` records the former name.

### test-port: projects generated earlier

`test-port` writes its own name into the header comment of every generated file, where earlier versions wrote `tosca-to-playwright`. Regenerating a project that an earlier version proved rewrites that header in every generated file. The proof hash changes, so levels L3 to L5 reopen and must be proven again, and files you edited receive `.t2p-new` copies. Projects that you do not regenerate are not affected. The full upgrade note is in [the test-port changelog](../plugins/test-port/CHANGELOG.md).

## Check the result

- `claude plugin list` shows no plugin with an earlier name.
- `claude plugin marketplace list` shows `devran` and no earlier `qa-*` marketplace.
- For uploaded skills, the skills page shows each skill once.
- Start one request with each new command. If a command is missing, see [troubleshooting.md](troubleshooting.md#a-command-is-missing).
