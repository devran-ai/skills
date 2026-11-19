# Pega Companion

The `pega` skill packaged as a Claude Code plugin. Claude designs, builds and tests Pega Infinity applications itself through Pega's Infinity Authoring plugin (`infinity-authoring`), which must be installed and configured first. Your Pega access and Claude Code's permission prompts are the controls; the plugin adds no hooks, MCP servers or settings.

## Install
Use the `pega-companion-install` package: double-click `install-windows.cmd` (Windows) or `install-mac.command` (macOS), then restart Claude. By hand: `claude plugin marketplace add <folder>/qa-pega`, then `claude plugin install pega-companion@qa-pega`.

## Use
Start requests with `/pega-companion:pega`, for example `/pega-companion:pega help`.

## Contents
- `skills/pega/`: the `pega` skill, identical to the published skill zip of the same version.

Support: LTS line 1.0.x, 12 months from 2026-11-17; patch releases carry fixes only.

Guides: `guides/pega-companion-user-guide.md` and `guides/pega-user-guide.md` in the marketplace folder. Licence: Apache 2.0 (`LICENSE.txt`).
