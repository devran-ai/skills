# Changelog

## 2.0.2 LTS - 2026-11-20
- Renamed from author-voice-companion (trademark-free name; no functional change). The plugin is now `author-voice` and the command is `/author-voice:author-voice` (was `/author-voice-companion:author-voice`); the skill name is unchanged.
- Contains the `author-voice` skill 2.0.2 (attribution line only; see its CHANGELOG).
- Added `NOTICE.txt` (non-affiliation and trademark attribution) and repository and homepage metadata; the owner and author string is now "Devran".

## 2.0.1 LTS - 2026-11-19
- Contains the `author-voice` skill 2.0.1 (documentation-only patch: claude.ai menu paths; see its CHANGELOG). No installer or plugin change.

## 2.0.0 LTS - 2026-11-18
- First release of the plugin, carrying the author-voice skill 2.0.0 LTS; supported for 12 months from 2026-11-18.
- Adds the `post-reviewer` agent: read-only (Read, Grep, Glob), fresh context, returns findings and a verdict, never a rewrite.
- Optional same-day platform-check notes and posted log in the plugin data folder; nothing else is stored.
- Installers for Windows (`install-windows.cmd`, `install.ps1`) and macOS (`install-mac.command`, `install.sh`).
