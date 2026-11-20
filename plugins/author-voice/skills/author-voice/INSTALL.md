# author-voice 2.0.2 LTS

This file describes the earlier private installer packages; for this repository's marketplace and release ZIPs see the repository README at https://github.com/devran-ai/skills.

Plans, writes, adapts and reviews content in your own voice for eleven channels, and drafts replies to comments on your own posts. Before writing it checks the platform's official sources for changes. It never publishes.

## Before you install
Remove or turn off author-voice 1.4.0 and any other LinkedIn or writing-style skill: two voice skills give mixed rules. Settings and profiles from 1.4.0 keep working.

## Install
- **claude.ai or Claude Desktop:** turn on code execution (Settings > Capabilities, "Code execution and file creation") for the lint script, and web search for the platform check. Then upload `author-voice-v2.0.2-lts.zip` on the skills page (Customize > Skills, then "+", "+ Create skill" and "Upload a skill"). Each person uploads it to their own account. To update, upload the new zip and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner may need to allow skills first (Organization settings > Plugins & skills, Policy tab), and web search is off until an owner turns it on. If skill sharing is on, the maintainer can share the skill instead; recipients then get updates automatically.
- **Claude Code:** install the `author-voice` plugin (it adds the independent reviewer), or the skill alone: macOS/Linux `unzip author-voice-v2.0.2-lts.zip -d ~/.claude/skills/`; Windows PowerShell `Expand-Archive author-voice-v2.0.2-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Skills enabled on claude.ai also load in Claude Code when you sign in with the same account. Use one route, not both: two copies drift apart.
- The Claude API is separate: skills uploaded on claude.ai are not available there.

## Use
Start a request with `/author-voice` (for example `/author-voice help`) so that Claude uses the skill. Start with `/author-voice setup`: role, audience, content language, and 5 to 15 pieces you wrote before using AI tools, to build your voice guide. Claude does not remember a profile between chats: paste it at the start of a chat, or keep it in a Project's knowledge. In Claude Code, keep it in a file you choose.

## Requirements
- Web search for the platform check (without it, drafts use the built-in facts and say so).
- Code execution for `scripts/lint.py` (Python 3.8 or later; without it, a manual checklist is used and the answer says so).

## Limits
The style rules are defaults you can change; the accuracy, privacy, disclosure and no-publishing rules cannot be changed. Platform facts are dated; the platform's own composer is the final word on limits. The disclosure guidance is information, not legal advice.

## Support
LTS line 2.0.x, supported for 12 months from 2026-11-18. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt. author-voice 1.4.0 LTS keeps its announced support until 2027-11-17 (security and correctness fixes); new features come in 2.0.x.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).
