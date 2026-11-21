# author-voice

The `author-voice` skill packaged as a Claude Code plugin, plus a `post-reviewer` agent: a read-only subagent (Read, Grep, Glob) that reviews a draft in a fresh context and returns findings and a verdict. The plugin adds no hooks, MCP servers or settings, and nothing in it can publish.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install author-voice@devran`. The catalog becomes installable with the first promoted release; until then nothing is released.

## Use
Start requests with `/author-voice:author-voice`, for example `/author-voice:author-voice help`.

## Contents
- `skills/author-voice/`: the `author-voice` skill, identical to the skill ZIP built from the same commit.
- `agents/post-reviewer.md`: the independent reviewer used by the skill's review mode.

## Data
The plugin stores nothing by itself. The skill keeps the day's platform-check notes (to reuse them the same day) and, if you ask for it, a posted log in `author-voice/` inside the plugin's data folder (`${CLAUDE_PLUGIN_DATA}`), which Claude Code deletes when you uninstall the plugin. Keep your profile in a file you choose, outside the plugin folder.

Maintenance window (best effort): LTS line skill 2.0.x, 12 months from 2026-11-18; plugin 2.0.3. Patch releases carry fixes only.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). Not affiliated with, endorsed by or sponsored by Anthropic, PBC, and not affiliated with the platforms named in its channel guides (LinkedIn, X, Instagram, YouTube, TikTok, Threads, Facebook, Reddit, Bluesky, Medium and others); their names are trademarks of their respective owners. Claude and Claude Code are trademarks of Anthropic, PBC; other platform and product names mentioned are trademarks of their respective owners. The names are used only to describe compatibility.
