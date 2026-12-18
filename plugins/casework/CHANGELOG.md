# Changelog: casework

## 1.1.2 LTS - 2026-12-18
- Contains the `casework` skill 4.2.2 (bug fix: the skill looks for the requirement before it writes expected results, and compares a run with the planned tests before it reports a pass; a client data note; corrected status texts; see its CHANGELOG). The plugin README has a client data note and a corrected install text.

## 1.1.1 LTS - 2026-12-18
- Contains the `casework` skill 4.2.1 (new `references/studio-navigation-26.md`: Infinity '26 click paths observed in a lab, for steps the user performs, and the rule not to give '26 Studio paths from memory; what the plugin 0.2.4 guides changed, such as case type authoring on '26; a version-first rule; a symlink fix in `set_base_url.mjs`; dated version snapshots; a skill-correction line in results). No plugin change.

## 1.1.0 LTS - 2026-12-09
- Contains the `casework` skill 4.2.0 (new `references/spec-driven.md`; Application Test generation; fixes found against Pega's own files; a corrected user-config location in two scripts; see its CHANGELOG). No plugin change.

## 1.0.8 LTS - 2026-11-26
- Contains the `casework` skill 4.1.6 (bug fix: a project-level config file was documented and reported as winning on its own; the server reads it only through `INFINITY_RULES_MCP_CONFIG_FILE`). No plugin change.

## 1.0.7 LTS - 2026-11-21
- Contains the `casework` skill 4.1.5 (documentation: claude.ai upload steps updated to the Plugins page, observed 2026-11-21). No plugin change.

## 1.0.6 LTS - 2026-11-20
- Contains the `casework` skill 4.1.4 (bug fix: `check_effective_config.mjs` reads Windows CRLF logs; see its CHANGELOG). No plugin change.

## 1.0.5 LTS - 2026-11-20
- Renamed from pega-companion (trademark-free name; no functional change). The plugin is now `casework`, the skill is `casework` (was `pega`) and the command is `/casework:casework` (was `/pega-companion:pega`).
- Contains the `casework` skill 4.1.3 (rename only; see its CHANGELOG).
- Added `NOTICE.txt` (non-affiliation and trademark attribution) and repository and homepage metadata; the owner and author string is now "Devran".
- Documentation: the skill's INSTALL.md is rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload); the README says the skill is identical to the skill ZIP built from the same commit; the NOTICE files name Anthropic's legal entity (Anthropic, PBC); the skill heading matches the new name. No functional change.

## 1.0.4 LTS - 2026-11-19
- Contains the `pega` skill 4.1.2 (documentation-only patch: claude.ai menu paths; see its CHANGELOG). No installer or plugin change.

## 1.0.3 LTS - 2026-11-19
- Fixed: the install check in the user guide named version 1.0.1 instead of the installed version. The build now fails when a guide names another version than the plugin. No skill, installer or plugin code change.

## 1.0.2 LTS - 2026-11-18
- Contains the `pega` skill 4.1.1 (documentation-only patch; see its CHANGELOG). No installer or plugin change.

## 1.0.1 LTS - 2026-11-17
- Fixed: the Windows installer (`install.ps1`) did not start. The name of Pega's plugin, which contains an apostrophe, was written into a single-quoted PowerShell string, so PowerShell could not parse the script. The build now escapes every value for the quoting context it lands in and refuses any installer that fails a parse check (bash `-n`; a PowerShell quote check). The macOS installer and the plugin itself are unchanged.

## 1.0.0 LTS - 2026-11-17
First LTS release.

- Contains the `pega` skill 4.1.0 (see its CHANGELOG in `skills/pega/`).
- One package per plugin (`pega-companion-install`), with installers for Windows (`install-windows.cmd`, `install.ps1`) and macOS (`install-mac.command`, `install.sh`). The installer requires the SHA-256 to match, installs the new version next to the old one and restores the old one if the install fails, keeps two earlier versions, picks the highest version by number, and removes the plugin with `--uninstall` / `-Uninstall`.
- Replaces the combined `qa-companions` package; the installer removes a copy installed from it.
- The plugin package no longer carries the claude.ai skill zip: claude.ai users upload the skill zip; Claude Code users install the plugin. Using both loads the skill twice.
- Plugin root now has `LICENSE.txt` and this CHANGELOG; descriptions name what the plugin does instead of internal terms.

## Earlier versions
0.1.x and 0.2.x were pre-release versions of the same plugin, distributed in the `qa-tosca`, `qa-pega` and `qa-companions` packages.
