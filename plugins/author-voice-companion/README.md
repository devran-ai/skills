# Author Voice Companion

The `author-voice` skill packaged as a Claude Code plugin, plus a `post-reviewer` agent: a read-only subagent (Read, Grep, Glob) that reviews a draft in a fresh context and returns findings and a verdict. The plugin adds no hooks, MCP servers or settings, and nothing in it can publish.

## Install
Use the `author-voice-companion-install` package: double-click `install-windows.cmd` (Windows) or `install-mac.command` (macOS), then restart Claude. By hand: `claude plugin marketplace add <folder>/qa-author-voice`, then `claude plugin install author-voice-companion@qa-author-voice`.

## Use
Start requests with `/author-voice-companion:author-voice`, for example `/author-voice-companion:author-voice help`.

## Contents
- `skills/author-voice/`: the `author-voice` skill, identical to the published skill zip of the same version.
- `agents/post-reviewer.md`: the independent reviewer used by the skill's review mode.

## Data
The plugin stores nothing by itself. The skill keeps the day's platform-check notes (to reuse them the same day) and, if you ask for it, a posted log in `author-voice/` inside the plugin's data folder (`${CLAUDE_PLUGIN_DATA}`), which Claude Code deletes when you uninstall the plugin. Keep your profile in a file you choose, outside the plugin folder.

Support: LTS line 2.0.x, 12 months from 2026-11-18; patch releases carry fixes only.

Guides: `guides/author-voice-companion-user-guide.md` and `guides/author-voice-user-guide.md` in the marketplace folder. Licence: Apache 2.0 (`LICENSE.txt`).
