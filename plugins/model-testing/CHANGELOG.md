# Changelog: model-testing

## 1.0.5 LTS - 2026-11-21
- Contains the `model-testing` skill 2.1.4 (documentation: claude.ai upload steps updated to the Plugins page, observed 2026-11-21). No plugin change.

## 1.0.4 LTS - 2026-11-20
- Renamed from tosca-companion (trademark-free name; no functional change). The plugin is now `model-testing`, the skill is `model-testing` (was `tosca`) and the command is `/model-testing:model-testing` (was `/tosca-companion:tosca`).
- Contains the `model-testing` skill 2.1.3 (rename only; see its CHANGELOG).
- Added `NOTICE.txt` (non-affiliation and trademark attribution) and repository and homepage metadata; the owner and author string is now "Devran". The Tricentis mcp-skills notice and licence text stay in the skill and are referenced from the plugin `NOTICE.txt`.
- Documentation: the skill's INSTALL.md is rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload); the README says the skill is identical to the skill ZIP built from the same commit; the NOTICE files name Anthropic's legal entity (Anthropic, PBC); the skill heading matches the new name. No functional change.

## 1.0.3 LTS - 2026-11-19
- Contains the `tosca` skill 2.1.2 (documentation-only patch: claude.ai menu paths; see its CHANGELOG). No installer or plugin change.

## 1.0.2 LTS - 2026-11-19
- Fixed: the install check in the user guide named version 1.0.0 instead of the installed version. The build now fails when a guide names another version than the plugin. No skill, installer or plugin code change.

## 1.0.1 LTS - 2026-11-18
- Contains the `tosca` skill 2.1.1 (documentation-only patch; see its CHANGELOG). No installer or plugin change.

## 1.0.0 LTS - 2026-11-17
First LTS release.

- Contains the `tosca` skill 2.1.0 (see its CHANGELOG in `skills/tosca/`).
- One package per plugin (`tosca-companion-install`), with installers for Windows (`install-windows.cmd`, `install.ps1`) and macOS (`install-mac.command`, `install.sh`). The installer requires the SHA-256 to match, installs the new version next to the old one and restores the old one if the install fails, keeps two earlier versions, picks the highest version by number, and removes the plugin with `--uninstall` / `-Uninstall`.
- Replaces the combined `qa-companions` package; the installer removes a copy installed from it.
- The plugin package no longer carries the claude.ai skill zip: claude.ai users upload the skill zip; Claude Code users install the plugin. Using both loads the skill twice.
- Plugin root now has `LICENSE.txt` and this CHANGELOG; descriptions name what the plugin does instead of internal terms.

## Earlier versions
0.1.x and 0.2.x were pre-release versions of the same plugin, distributed in the `qa-tosca`, `qa-pega` and `qa-companions` packages.
