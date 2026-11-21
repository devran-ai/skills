# wiki-pages 1.2.3 LTS

Writes, updates and independently reviews professional Confluence pages, Dutch (nl-NL) by default or in another language on request, from brief to publication-ready text, with review findings tracked by ID (CF-001 and up).

Status: the marketplace and the release assets become available with the first promoted release of https://github.com/devran-ai/skills. Until then, the steps below describe the intended channels. The commands come from Claude Code's documentation and have not been run against this repository yet.

## Upgrading from an earlier private distribution
Remove the older `confluence-content-*` skills (creator, reviewer, orchestrator) and the skill `confluence-content` (renamed to `wiki-pages`) first: a different name does not replace them, and both would answer the same requests. See https://github.com/devran-ai/skills/blob/main/docs/migration.md for the full steps and the old-to-new name table.

## Install
Use one route only. Two routes load the skill twice, and the copies drift apart.

- **Claude Code, from the marketplace (recommended):**
  1. Add the marketplace once: `claude plugin marketplace add devran-ai/skills`.
  2. Install the plugin: `claude plugin install wiki-pages@devran`.
  3. Run `/reload-plugins` in an open session, or start a new one.
  Update with `claude plugin update wiki-pages@devran`. Remove with `claude plugin uninstall wiki-pages@devran`.
- **Claude Code, from the plugin ZIP:** download `wiki-pages-<plugin version>.zip` and `SHA256SUMS.txt` from the GitHub release and verify the checksum (macOS, Linux: `grep -F " <file>" SHA256SUMS.txt | shasum -a 256 -c -`; Windows PowerShell: `Get-FileHash -Algorithm SHA256 <file>`, then compare the value with `SHA256SUMS.txt`). Extract the ZIP and start Claude Code with `claude --plugin-dir <folder>/wiki-pages`. This loads the plugin for one session only and nothing updates it. See https://github.com/devran-ai/skills/blob/main/docs/installation.md.
- **claude.ai or Claude Desktop chat** (step 1 follows Anthropic's Help Center article "Use skills in Claude", checked 2026-11-20; steps 2 to 5 are the upload screens observed on claude.ai on 2026-11-21; Anthropic may rename menus):
  1. Turn on code execution: Settings > Capabilities, "Code execution and file creation" (called "Create and edit files" in the updated Settings layout).
  2. Open Plugins, then Your plugins.
  3. Select Add, then Upload plugin.
  4. Upload `wiki-pages-v1.2.3-lts.zip` and select Upload. The page confirms "wiki-pages is added and ready to use". If the account already has a skill with this name, it asks "Replace existing plugin?": replace only an older version of the same skill.
  Each person uploads it to their own account. To update, upload the new ZIP (or use Upload new version in the skill's menu) and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner enables code execution and skills in Organization settings > Plugins & skills (Policy tab). If skill sharing is on, the maintainer can share the skill instead.
- **Claude Code, local copy of the skill ZIP:** macOS or Linux: `unzip wiki-pages-v1.2.3-lts.zip -d ~/.claude/skills/` (all projects) or `-d .claude/skills/` (one project). Windows PowerShell: `Expand-Archive wiki-pages-v1.2.3-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Each creates the `wiki-pages/` folder; then start a new session.
- The Claude API has its own mechanism for skills. It is not covered here and not yet verified for this skill.

## Use
Start a request with `/wiki-pages:wiki-pages` (plugin) or `/wiki-pages` (skill copy), for example `/wiki-pages:wiki-pages help`, so that Claude uses the skill; a plain request may not load it. `help` shows what it can do here; no setup is needed after installation.

## Requirements
Drafting and review work anywhere. Publishing needs a Confluence connector or API access and your explicit consent; without one you get paste-ready text and a conversion list. On Confluence Cloud, the Atlassian Rovo MCP server is the usual connector; Data Center gets paste-ready content or REST.

## Language
Pages, placeholders and replacement text are written in Dutch (nl-NL) by default. Once the skill is loaded, a page language you name in the request is used right away. Whether Claude loads the skill on its own (automatic discovery) depends on its description, which covers pages in any requested language; to be sure it is used, start with the command above. Replies, briefs, handover notes, status reports and review reports are in English unless you explicitly ask for another language.

## Support
LTS line 1.2.x, supported for 12 months from 2026-11-17. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).
