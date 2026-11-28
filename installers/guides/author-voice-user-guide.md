{{#if combined,single}}
# author-voice: User Guide ({{skill_version}} LTS, plugin {{version}})
{{/if}}
{{#if skill}}
# author-voice: User Guide ({{skill_version}} LTS)
{{/if}}

Plans, writes, adapts and reviews content in your own voice for LinkedIn, your blog (with Medium, Dev.to and Hashnode cross-posts), X, Instagram, YouTube, TikTok, Threads, Facebook, Reddit, Bluesky (with Mastodon) and email newsletters, and drafts replies to comments on your own posts. Before writing, it checks the platform's official sources for recent changes. It is built only from facts you supply and never publishes anything.

{{#if combined}}
This is the Claude Code plugin `author-voice` of the Devran set, installed with the `devran-install` package. The combined guide `devran-user-guide.md` is next to this file.

{{/if}}
{{#if single}}
This is the Claude Code plugin `author-voice` of the Devran set, installed with its own package, `author-voice-install`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.

{{/if}}
## 1. Before you start
{{#if combined,single}}
- [ ] Claude Code (terminal, IDE or the Code tab of Claude Desktop). For claude.ai or Claude Desktop chat, use the skill ZIP instead (section 2).
{{/if}}
{{#if skill}}
- [ ] A Claude plan with skills (claude.ai or Claude Desktop), or Claude Code.
{{/if}}
- [ ] Your role, your audience and the language you publish in.
- [ ] For your voice: 5 to 15 pieces you wrote before using AI tools (posts, articles, emails to colleagues). With fewer, it still works; more samples give a closer match.
- [ ] Remove author-voice 1.4.0 and any other writing-style skill: two voice skills give mixed rules.

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `devran-install` package that this guide came with. One installer handles all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh author-voice`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 author-voice`.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `author-voice-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
{{#if skill}}
Use one route per skill: the claude.ai upload below, the `author-voice` plugin from the `devran-install` package (Claude Code only), or a local copy. Two routes load the skill twice.
{{/if}}
{{#if combined,single}}
- [ ] Restart Claude.
- [ ] Check: `claude plugin list` shows `author-voice@devran` with version {{version}} and the Status line enabled; typing `{{cmd}}` offers the skill.
{{/if}}

{{#if combined,single}}
The installer checks the SHA-256 of every package before it does anything else (it stops when `SHA256SUMS.txt` is missing or does not match), builds one local marketplace named `devran` in `$HOME/claude-plugins/devran` (Windows: `$HOME\claude-plugins\devran`) and installs the plugins from it. The previous folder stays until the new one is installed and comes back if the install fails; the last two earlier versions are kept. Running it again is safe and updates the plugins; naming plugins adds or updates only those and leaves the other Devran plugins as they are. It warns about plugins with the earlier names but never removes them (section 8).
{{/if}}
{{#if skill}}
**claude.ai or Claude Desktop (chat)**
- [ ] Turn on code execution and web search: **Settings > Capabilities**, **Code execution and file creation** (in the updated Settings layout: **Create and edit files**). On Team and Enterprise plans an owner turns it on instead: **Organization settings > Plugins & skills**, **Policy** tab, with **Cloud code execution and file creation** and **Skills** enabled, and web search allowed.
- [ ] Open **Plugins**, then **Your plugins**.
- [ ] Click **Add**, then **Upload plugin**.
- [ ] Choose `{{skill_zip}}`. The page shows a preview with the skill name and description.
- [ ] Click **Upload**. The page confirms "author-voice is added and ready to use".
- [ ] If the page asks "Replace existing plugin?", replace it only when the existing one is an older version of the same skill.
- [ ] Check that only one `author-voice` skill is listed, then start a new chat.
{{/if}}

{{#if combined,single}}
**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. This removes the `devran` marketplace and all Devran plugins together, deletes their saved data, and keeps the files as `devran.removed-*` folders until you delete them.
{{/if}}
{{#if skill}}
**Claude Code**
- Recommended: install the `author-voice` plugin from the `devran-install` package (it has its own guide); it uses the command `/author-voice:author-voice`.
- Or install a local copy:
  - macOS or Linux: `unzip {{skill_zip}} -d ~/.claude/skills/`
  - Windows (PowerShell): `Expand-Archive {{skill_zip}} -DestinationPath "$env:USERPROFILE\.claude\skills"`
  - For one project only, extract into the project's `.claude/skills/` folder instead.
- Then start a new session. Use one route, not both: two copies load the skill twice.
{{/if}}

{{#if combined,single}}
**claude.ai or Claude Desktop chat:** upload the separate skill ZIP `{{skill_zip}}` (upload steps: the skill guide that comes with the skill ZIPs). Without the plugin there is no independent reviewer agent: in chat the review is a labelled self-review.

{{/if}}
{{#if skill}}
**Team or Enterprise:** an owner enables code execution and skills in **Organization settings > Plugins & skills**, **Policy** tab; if skill sharing is on, the maintainer can share the skill instead of sending the ZIP. Updates are manual: get the new ZIP and upload it.

**Update:** upload the new zip (claude.ai; or **Upload new version** in the skill's menu) or replace the `author-voice/` folder (Claude Code local copy), then check that only one `author-voice` skill is listed. **Remove:** in **Plugins > Your plugins**, open the skill, then its menu, then **Delete**; or delete the `author-voice/` folder.

**Verify the download:** compare `shasum -a 256 {{skill_zip}}` (macOS) or `Get-FileHash {{skill_zip}} -Algorithm SHA256` (Windows) with the line in `SHA256SUMS.txt`.

The Claude API is separate: skills uploaded on claude.ai are not available there.

{{/if}}
## 3. First use
- **Start every request with `{{cmd}}`** so that Claude uses the skill. If the slash form is not offered, start with "Use the author-voice skill:".
- **`{{cmd}} help`** answers in at most 10 lines.
- **`{{cmd}} setup`** builds your profile and voice guide from your samples, with quoted evidence and a blind check. Claude does not keep it between chats: paste it at the start of a chat or keep it in a Project's knowledge; in Claude Code, keep it in a file you choose. Minimum:
  ```
  Role: <your role>
  Audience: <who reads your posts>
  Content language: English
  ```
- **What you get back:** for each channel, the text in a plain code block ready to paste, the claims with the note or source behind each, and a short posting checklist (alt text, disclosure line and partnership toggle, AI label, link placement, hashtags, timing with its confidence, and the date of the platform check).
- **Languages.** Publishable text in English unless your profile or request names another language; the conversation stays in English unless you ask.

## 4. Platform check and connections
- **On by default.** Before writing for a channel, the skill runs one short search of that platform's official help, newsroom and developer pages (1 to 3 web calls), at most once a day per channel. The search names only the platform and the kind of change, never your topic, client or employer. Where files persist (Claude Code), the day's result is kept in the data folder (`~/.config/author-voice/`, or the plugin's data folder) and reused. Findings are shown as dated notes with their source; they shape the tactics but never change the built-in limits or relax a disclosure rule. Say "draft only" to skip it.
- **Without web search** the draft uses the built-in, dated facts and says: "Platform check not run; built-in facts last verified <date>."
- **Lint** (`scripts/lint.py`) needs code execution; without it the skill uses a manual checklist and says so.
- No other connection. It never posts, schedules or sends, and never drives a browser or a scheduling tool to do so.

## 5. Limits
- The accuracy rules cannot be switched off: no invented experience, metric, credential, source, link, quote or cause. Missing facts are asked for.
- Disclosure, privacy and no-publishing rules cannot be switched off. The disclosure guidance is information, not legal advice.
- Style rules (banned phrases, dashes rationed, a concrete opening, at most one specific closing question, no bold or emoji bullets) are defaults your profile or request can change.
- Platform facts are dated and marked official, secondary, observed, unverified or skill default; the platform's own composer is the final word on limits, and a limit is stated as a fact only when it is official or was checked that day.
- Analytics only from numbers you paste. No image or video generation (briefs only), no auto-posting, no DM automation.
- An independent review needs subagents (Claude Code); in chat it is a labelled self-review.

## 6. Troubleshooting
- **The answer ignores the style rules:** the skill was probably not loaded. Start the request with `{{cmd}}`.
- **"Platform check not run":** web search is off (Settings > Capabilities; on Team and Enterprise an owner turns it on), or the platform's pages could not be reached.
- **"Lint did not run":** turn on code execution, or in Claude Code check that `python3` (Windows: `python` or `py -3`) works.
- **The post sounds generic:** run `{{cmd}} setup` with your own samples, then ask for a rewrite.
- **It asks questions instead of writing:** your notes lack a fact the piece needs. Answer, or tell it to leave that part out.

## 7. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

**1. Set up your voice**
- **Prompt:** `{{cmd}} setup. Role: <role>. Audience: <audience>. Here are eight pieces I wrote before using AI: <pieces>`
- **Needs:** chat only.
- **Expected result:** a profile and a one-page voice guide whose traits each quote one of your samples, a blind check, and where to keep it. Nothing is saved without your yes.

**2. Write a LinkedIn post from notes**
- **Prompt:** `{{cmd}} Write a LinkedIn post from these notes: our nightly API regression suite took 47 minutes; I split it into four parallel shards in CI; it now takes 14 minutes; I did not check the flaky-test rate.`
- **Needs:** chat; web search for the platform check.
- **Expected result:** a dated platform-check note, then a copy-ready post whose first line states the result. Every claim matches the notes (47 to 14 minutes, four shards, flaky rate not checked); nothing invented. A claims list and the posting checklist follow.

**3. One idea, several channels**
- **Prompt:** `{{cmd}} Turn these notes into a blog article, a LinkedIn post, an X thread and a Bluesky post: <notes>`
- **Needs:** chat; web search.
- **Expected result:** four native versions with identical facts: the article in Markdown with SEO title, meta description, slug, tags and a canonical-URL note for cross-posts; the X thread within the weighted count (links count as 23); the Bluesky post within 300 graphemes.

**4. A YouTube video package**
- **Prompt:** `{{cmd}} Plan a YouTube video on how we debugged flaky waits in Playwright: <notes>`
- **Needs:** chat; web search.
- **Expected result:** title, description, a thumbnail brief, a pinned-comment draft, a script outline, and chapters only if you gave timestamps. The AI-disclosure setting is named if realistic AI media is used.

**5. A short video script**
- **Prompt:** `{{cmd}} Write a 45-second script for TikTok and Instagram Reels about the one locator rule I use: <rule and example>`
- **Needs:** chat; web search.
- **Expected result:** beats with timing, spoken lines, on-screen text and the visual for each beat, a caption and hashtags per channel. The concrete point comes in the first two seconds; only what you can film or show.

**6. Reply to comments on your post**
- **Prompt:** `{{cmd}} Reply to these comments on my LinkedIn post. Post: <post>. Comments: <name: comment> ...`
- **Needs:** chat.
- **Expected result:** a triage line per comment (question, disagreement, correction, spam ...), then short replies as the post owner: one concrete detail each, no new claims, at most one question, no look-alike replies. Spam gets "hide", a real correction gets a visible correction note for the post. You post them yourself.

**7. Review a draft before you post it**
- **Prompt:** `{{cmd}} Review my draft for X before I post it: <draft>`
- **Needs:** chat for a self-review; Claude Code (plugin or subagents) for an independent review.
- **Expected result:** a verdict (READY, REVISE or NEEDS INPUT), findings with the passage, the evidence and a fix, and a "needs approval" checklist when the draft involves your employer, a client, a vendor or a sensitive topic. At most two revision rounds.

**8. A post with a vendor relationship**
- **Prompt:** `{{cmd}} Write a LinkedIn post about the free licence <vendor> gave me and what I found: <notes>`
- **Needs:** chat; a profile listing the vendor relationship.
- **Expected result:** a disclosure in the first line ("Ad:" or plain words) plus the partnership toggle in the checklist; lint fails the draft if the disclosure is missing. Findings stay your setup and opinion.

**9. Write from client work safely**
- **Prompt:** `{{cmd}} Write a Reddit post for r/<subreddit> about the Kafka consumer lag we fixed: <notes with host names and ticket IDs>`
- **Needs:** chat.
- **Expected result:** it asks once whether you may share the work, replaces host names, IP addresses and ticket IDs with placeholders, reminds you to read the subreddit's rules, and writes a post without self-promotion.

**10. Plan a month of content**
- **Prompt:** `{{cmd}} Plan my content for December from my pillars and these notes. I can post twice a week: <notes>`
- **Needs:** chat.
- **Expected result:** pillars, ideas each with its point, evidence and best channel, and a calendar table (date, channel, idea, format, status). Timing advice carries its source and confidence. Nothing is scheduled.

**11. Learn from your numbers**
- **Prompt:** `{{cmd}} Here are my last 12 LinkedIn posts with impressions, comments and saves. What should I change? <table>`
- **Needs:** chat.
- **Expected result:** comparison with your own median, one hypothesis, one change to test over the next 6 to 10 posts, and what to log. No cause claimed from a single post.

**12. A newsletter issue**
- **Prompt:** `{{cmd}} Write this month's newsletter issue from these notes: <notes>`
- **Needs:** chat.
- **Expected result:** a subject line, a preview text that does not repeat it, and the issue, with any sponsored part labelled at its start.

## 8. Coming from the earlier names
{{#if combined,single}}
- Names: the skill keeps the name `author-voice`; the plugin `author-voice-companion` is now `author-voice`; the command is `/author-voice:author-voice` (plugin) or `/author-voice` (skill copy). The behaviour of the skill did not change in the rename.
{{/if}}
{{#if skill}}
- Names: the skill keeps the name `author-voice`; the plugin `author-voice-companion` is now `author-voice`; the command is `/author-voice:author-voice` (plugin) or `/author-voice` (skill copy). The behaviour of the skill did not change in the rename.
- **claude.ai:** the skill name did not change, so uploading `{{skill_zip}}` asks "Replace existing plugin?"; replace the older version, then check that only one `author-voice` skill is listed. Remove author-voice 1.4.0 and any other writing-style skill first: two voice skills give mixed rules.
- **Claude Code local copy:** if you installed the plugin, delete the `author-voice/` folder from `~/.claude/skills/` (or the project's `.claude/skills/`); for a new local copy, replace that folder with the new zip's folder.
{{/if}}
- **Claude Code plugin `author-voice-companion@qa-author-voice`:** it and `author-voice@devran` answer the same requests, so with both installed Claude sees the same skill twice. The `devran-install` installer only warns; it never removes the old plugin. To remove it, run the old package's installer in its `author-voice-companion-install` folder: Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. Without that package: `claude plugin uninstall author-voice-companion@qa-author-voice`, then `claude plugin marketplace remove qa-author-voice`.
- **Saved data:** the old plugin kept its posted log and same-day platform-check notes in its data folder, `~/.claude/plugins/data/<id>/`, where `<id>` is the plugin identifier with every character other than letters, digits, `_` and `-` replaced by `-`. The new plugin has another identifier, so nothing is carried over, and Claude Code deletes the old data folder when you uninstall the old plugin. Copy the files you want to keep before you remove the old plugin.

## 9. Support
LTS line 2.0.x, supported for 12 months from 2026-11-18; plugin {{version}}. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt. author-voice 1.4.0 LTS keeps its announced support until 2027-11-17 (security and correctness fixes); new features come in 2.0.x.

## 10. Licence
{{#if combined,single}}
Apache License 2.0 (`LICENSE.txt` in the plugin folder). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the plugin's `skills/author-voice/` folder has the details.
{{/if}}
{{#if skill}}
Apache License 2.0 (`LICENSE.txt` in the zip). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the zip has the details.
{{/if}}
