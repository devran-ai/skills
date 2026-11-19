# Tosca Companion

The `tosca` skill packaged as a Claude Code plugin. Claude does Tricentis Tosca Commander work itself through the Tosca MCP server, TCShell or TCAPI, choosing the path that fits. Your Tosca rights and Claude Code's permission prompts are the controls; the plugin adds no hooks, MCP servers or settings.

## Install
Use the `tosca-companion-install` package: double-click `install-windows.cmd` (Windows) or `install-mac.command` (macOS), then restart Claude. By hand: `claude plugin marketplace add <folder>/qa-tosca`, then `claude plugin install tosca-companion@qa-tosca`.

## Use
Start requests with `/tosca-companion:tosca`, for example `/tosca-companion:tosca help`.

## Contents
- `skills/tosca/`: the `tosca` skill, identical to the published skill zip of the same version.

Support: LTS line 1.0.x, 12 months from 2026-11-17; patch releases carry fixes only.

Guides: `guides/tosca-companion-user-guide.md` and `guides/tosca-user-guide.md` in the marketplace folder. Licence: Apache 2.0 (`LICENSE.txt`).
