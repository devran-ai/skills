# author-voice 2.0.3 LTS

Plans, writes, adapts and reviews content in your own voice for eleven channels, and drafts replies to comments on your own posts. Before writing it checks the platform's official sources for changes. It never publishes.

Status: the marketplace and the release assets become available with the first promoted release of https://github.com/devran-ai/skills. Until then, the steps below describe the intended channels. The commands come from Claude Code's documentation and have not been run against this repository yet.

## Upgrading from an earlier private distribution
Remove or turn off any other LinkedIn or writing-style skill, and any earlier author-voice skill: two voice skills give mixed rules. The plugin `author-voice-companion` was renamed to `author-voice`; its data folder is not carried over automatically. See https://github.com/devran-ai/skills/blob/main/docs/migration.md for the full steps and the old-to-new name table.

## Install
Use one route only. Two routes load the skill twice, and the copies drift apart.

- **Claude Code, from the marketplace (recommended):**
  1. Add the marketplace once: `claude plugin marketplace add devran-ai/skills`.
  2. Install the plugin (it adds the independent `post-reviewer` agent): `claude plugin install author-voice@devran`.
  3. Run `/reload-plugins` in an open session, or start a new one.
  Update with `claude plugin update author-voice@devran`. Remove with `claude plugin uninstall author-voice@devran`.
- **Claude Code, from the plugin ZIP:** download `author-voice-<plugin version>.zip` and `SHA256SUMS.txt` from the GitHub release and verify the checksum (macOS, Linux: `grep -F " <file>" SHA256SUMS.txt | shasum -a 256 -c -`; Windows PowerShell: `Get-FileHash -Algorithm SHA256 <file>`, then compare the value with `SHA256SUMS.txt`). Extract the ZIP and start Claude Code with `claude --plugin-dir <folder>/author-voice`. This loads the plugin for one session only and nothing updates it. See https://github.com/devran-ai/skills/blob/main/docs/installation.md.
- **claude.ai or Claude Desktop chat** (step 1 follows Anthropic's Help Center article "Use skills in Claude", checked 2026-11-20; steps 2 to 5 are the upload screens observed on claude.ai on 2026-11-21; Anthropic may rename menus):
  1. Turn on code execution: Settings > Capabilities, "Code execution and file creation" (called "Create and edit files" in the updated Settings layout). Also turn on web search, which the platform check uses.
  2. Open Plugins, then Your plugins.
  3. Select Add, then Upload plugin.
  4. Upload `author-voice-v2.0.3-lts.zip` and select Upload. The page confirms "author-voice is added and ready to use". If the account already has a skill with this name, it asks "Replace existing plugin?": replace only an older version of the same skill.
  Each person uploads it to their own account. To update, upload the new ZIP (or use Upload new version in the skill's menu) and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner enables code execution and skills in Organization settings > Plugins & skills (Policy tab). Web search is off until an owner turns it on. If skill sharing is on, the maintainer can share the skill instead.
- **Claude Code, local copy of the skill ZIP:** macOS or Linux: `unzip author-voice-v2.0.3-lts.zip -d ~/.claude/skills/` (all projects) or `-d .claude/skills/` (one project). Windows PowerShell: `Expand-Archive author-voice-v2.0.3-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Each creates the `author-voice/` folder; then start a new session.
- The Claude API has its own mechanism for skills. It is not covered here and not yet verified for this skill.

## Use
Start a request with `/author-voice:author-voice` (plugin) or `/author-voice` (skill copy), for example `/author-voice:author-voice help`, so that Claude uses the skill. Start with `setup`: role, audience, content language, and 5 to 15 pieces you wrote before using AI tools, to build your voice guide. Claude does not remember a profile between chats: paste it at the start of a chat, or keep it in a Project's knowledge. In Claude Code, keep it in a file you choose.

## Requirements
- Web search for the platform check (without it, drafts use the built-in facts and say so).
- Code execution for `scripts/lint.py` (Python 3.8 or later; without it, a manual checklist is used and the answer says so).

## Limits
The style rules are defaults you can change; the accuracy, privacy, disclosure and no-publishing rules cannot be changed. Platform facts are dated; the platform's own composer is the final word on limits. The disclosure guidance is information, not legal advice.

## Support
LTS line 2.0.x, supported for 12 months from 2026-11-18. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).
