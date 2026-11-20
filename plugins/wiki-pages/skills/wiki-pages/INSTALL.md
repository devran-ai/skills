# wiki-pages 1.2.2 LTS

This file describes the earlier private installer packages; for this repository's marketplace and release ZIPs see the repository README at https://github.com/devran-ai/skills.

Writes, updates and independently reviews professional Confluence pages, Dutch (nl-NL) by default or in another language on request, from brief to publication-ready text, with review findings tracked by ID (CF-001 and up).

## Before you install
If you have older `confluence-content-*` skills (creator, reviewer, orchestrator), or the skill `confluence-content` (renamed to `wiki-pages`), remove them first: a different name does not replace them, and both would answer the same requests.

## Install
- **claude.ai or Claude Desktop:** turn on code execution (Settings > Capabilities, "Code execution and file creation"), then upload this zip on the skills page (Customize > Skills, then "+", "+ Create skill" and "Upload a skill"). Each person uploads it to their own account. To update, upload the new zip and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner may need to allow skills first (Organization settings > Plugins & skills, Policy tab). If skill sharing is on, the maintainer can share the skill instead; recipients then get updates automatically.
- **Claude Code:** skills you enable on claude.ai load in Claude Code when you sign in with the same account (Claude Code 2.1.273 or later; not with an API key or a third-party cloud provider). Or install locally: macOS/Linux `unzip wiki-pages-v1.2.2-lts.zip -d ~/.claude/skills/`; Windows PowerShell `Expand-Archive wiki-pages-v1.2.2-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"` (or the project's `.claude/skills/` for one project). This creates the `wiki-pages/` folder; then start a new session. Use one route, not both: two copies drift apart.
- The Claude API is separate: skills uploaded on claude.ai are not available there.

## Use
Start a request with `/wiki-pages` (for example `/wiki-pages help`) so that Claude uses the skill; a plain request may not load it. `/wiki-pages help` shows what it can do here; no setup is needed after upload.

## Requirements
Drafting and review work anywhere. Publishing needs a Confluence connector or API access and your explicit consent; without one you get paste-ready text and a conversion list. On Confluence Cloud, the Atlassian Rovo MCP server is the usual connector; Data Center gets paste-ready content or REST.

## Language
Pages, placeholders and replacement text are written in Dutch (nl-NL) by default. Once the skill is loaded, a page language you name in the request is used right away. Whether Claude loads the skill on its own (automatic discovery) depends on its description, which covers pages in any requested language; to be sure it is used, start with `/wiki-pages`. Replies, briefs, handover notes, status reports and review reports are in English unless you explicitly ask for another language.

## Support
LTS line 1.2.x, supported for 12 months from 2026-11-17. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).
