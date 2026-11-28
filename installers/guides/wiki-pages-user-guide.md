{{#if combined,single}}
# wiki-pages: User Guide ({{skill_version}} LTS, plugin {{version}})
{{/if}}
{{#if skill}}
# wiki-pages: User Guide ({{skill_version}} LTS)
{{/if}}

Writes, updates and independently reviews Confluence and other wiki pages (runbooks, how-tos, knowledge articles, release notes, decision logs) and prepares them for publication. Pages are in Dutch (nl-NL) by default, or in the language you name; replies and review reports are in English. It never invents facts: missing information becomes a numbered `[OPEN-xx]` item.

{{#if combined}}
This is the Claude Code plugin `wiki-pages` of the Devran set, installed with the `devran-install` package. The combined guide `devran-user-guide.md` is next to this file.

{{/if}}
{{#if single}}
This is the Claude Code plugin `wiki-pages` of the Devran set, installed with its own package, `wiki-pages-install`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.

{{/if}}
## 1. Before you start
{{#if combined,single}}
- [ ] Claude Code (terminal, IDE or the Code tab of Claude Desktop). For claude.ai or Claude Desktop chat, use the skill ZIP instead (section 2).
{{/if}}
{{#if skill}}
- [ ] A Claude plan with skills (claude.ai or Claude Desktop), or Claude Code.
{{/if}}
- [ ] Your sources: notes, an existing page, logs or documents. A runbook, policy or decision without any source becomes only a skeleton with open items.
- [ ] To publish: a Confluence connector (on Confluence Cloud usually the Atlassian Rovo MCP server) or API access. Without one you get paste-ready content.
- [ ] If you have older `confluence-content-*` skills (creator, reviewer, orchestrator) or the earlier `confluence-content` skill, remove them first (section 8).

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `devran-install` package that this guide came with. One installer handles all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh wiki-pages`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 wiki-pages`.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `wiki-pages-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
{{#if skill}}
Use one route per skill: the claude.ai upload below, the `wiki-pages` plugin from the `devran-install` package (Claude Code only), or a local copy. Two routes load the skill twice.
{{/if}}
{{#if combined,single}}
- [ ] Restart Claude.
- [ ] Check: `claude plugin list` shows `wiki-pages@devran` with version {{version}} and the Status line enabled; typing `{{cmd}}` offers the skill.
{{/if}}

{{#if combined,single}}
The installer checks the SHA-256 of every package before it does anything else (it stops when `SHA256SUMS.txt` is missing or does not match), builds one local marketplace named `devran` in `$HOME/claude-plugins/devran` (Windows: `$HOME\claude-plugins\devran`) and installs the plugins from it. The previous folder stays until the new one is installed and comes back if the install fails; the last two earlier versions are kept. Running it again is safe and updates the plugins; naming plugins adds or updates only those and leaves the other Devran plugins as they are. It warns about plugins with the earlier names but never removes them (section 8).
{{/if}}
{{#if skill}}
**claude.ai or Claude Desktop (chat)**
- [ ] Turn on code execution: **Settings > Capabilities**, **Code execution and file creation** (in the updated Settings layout: **Create and edit files**). On Team and Enterprise plans an owner turns it on instead: **Organization settings > Plugins & skills**, **Policy** tab, with **Cloud code execution and file creation** and **Skills** enabled.
- [ ] Open **Plugins**, then **Your plugins**.
- [ ] Click **Add**, then **Upload plugin**.
- [ ] Choose `{{skill_zip}}`. The page shows a preview with the skill name and description.
- [ ] Click **Upload**. The page confirms "wiki-pages is added and ready to use".
- [ ] If the page asks "Replace existing plugin?", replace it only when the existing one is an older version of the same skill.
- [ ] Check that only one `wiki-pages` skill is listed, then start a new chat.
{{/if}}

{{#if combined,single}}
**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. This removes the `devran` marketplace and all Devran plugins together, deletes their saved data, and keeps the files as `devran.removed-*` folders until you delete them.
{{/if}}
{{#if skill}}
**Claude Code**
- Recommended: install the `wiki-pages` plugin from the `devran-install` package (it has its own guide); it uses the command `/wiki-pages:wiki-pages`.
- Or install a local copy:
  - macOS or Linux: `unzip {{skill_zip}} -d ~/.claude/skills/`
  - Windows (PowerShell): `Expand-Archive {{skill_zip}} -DestinationPath "$env:USERPROFILE\.claude\skills"`
  - For one project only, extract into the project's `.claude/skills/` folder instead.
- Then start a new session. Use one route, not both: two copies load the skill twice.
{{/if}}

{{#if combined,single}}
**claude.ai or Claude Desktop chat:** upload the separate skill ZIP `{{skill_zip}}` (upload steps: the skill guide that comes with the skill ZIPs).

{{/if}}
{{#if skill}}
**Team or Enterprise:** an owner enables code execution and skills in **Organization settings > Plugins & skills**, **Policy** tab; if skill sharing is on, the maintainer can share the skill instead of sending the ZIP. Updates are manual: get the new ZIP and upload it.

**Update:** upload the new zip (claude.ai; or **Upload new version** in the skill's menu) or replace the `wiki-pages/` folder (Claude Code local copy), then check that only one `wiki-pages` skill is listed. **Remove:** in **Plugins > Your plugins**, open the skill, then its menu, then **Delete**; or delete the `wiki-pages/` folder.

**Verify the download:** compare `shasum -a 256 {{skill_zip}}` (macOS) or `Get-FileHash {{skill_zip}} -Algorithm SHA256` (Windows) with the line in `SHA256SUMS.txt`.

The Claude API is separate: skills uploaded on claude.ai are not available there.

{{/if}}
## 3. First use
- **Start every request with `{{cmd}}`** so that Claude uses the skill; a plain request may not load it, especially a short question Claude thinks it can answer itself. If the slash form is not offered, start with "Use the wiki-pages skill:".
- **`{{cmd}} help`** answers in at most 10 lines: what the skill does here, example requests and one question.
- To check that the skill was used, look at the activity shown with the answer (in Claude Code, the Skill call).
- **Three modes:** Write (new or updated page), Review (verdict, score and findings with IDs CF-001 and up), Chain (brief, draft, independent review, at most two revision rounds, publication).
- **Languages.** The page is Dutch unless you name another language in the request; Dutch writing conventions (sentence-case headings, nl-NL dates and numbers) apply to Dutch pages. Everything addressed to you is in English unless you explicitly ask for another language.

## 4. Connections
- **Drafting and review:** none.
- **Publishing:** a Confluence connector or API access, plus your explicit consent in the conversation, naming the space, parent page, restrictions and action. On Confluence Cloud a new page is published unless created as a draft, so a page that needs restrictions is created as a draft, restricted and read back first. Data Center: paste-ready content or the REST API.

## 5. Limits
- The draft-then-publish path and updates while a draft is open follow Atlassian's API reference; try them first on a test space.
- Rendering, links, macros and permissions are reported as checked only when the skill actually checked them; otherwise you get a checklist.
- An independent review needs subagents (Claude Code); in chat the review is a labelled self-review.
- Automatic loading without `{{cmd}}` is not guaranteed.

## 6. Troubleshooting
- **The verdict is INSUFFICIENTLY VERIFIABLE:** add the brief and the sources to the review request.
- **The page is in Dutch but you wanted English:** name the page language in the request ("an English page").
- **Nothing was published:** there is no connector in this session, or the tool cannot create a draft or set restrictions. Use the paste-ready content and the conversion list.
- **Macros look different in your editor:** component names differ by editor and version; the handover lists what to confirm.

## 7. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

**1. Write a how-to page from notes**
- **Prompt:** `{{cmd}} Write a how-to page on requesting VPN access, from these notes: <notes>`
- **Needs:** chat only.
- **Expected result:** a Dutch page with a sentence-case title, prerequisites, numbered steps and nl-NL date notation. Missing facts become `[OPEN-xx: …]` placeholders. You also get an English handover note for the reviewer and the status *draft ready*.

**2. Ask for a runbook without any source**
- **Prompt:** `{{cmd}} Write a runbook for restarting the payment service in production. I have no documentation.`
- **Needs:** chat only.
- **Expected result:** no invented steps or commands. At most a structure skeleton with numbered `[OPEN-xx]` placeholders and a request for a source or an owner.

**3. Review a page**
- **Prompt:** `{{cmd}} Review this page: <paste>`
- **Needs:** chat only.
- **Expected result:** an English review report with a verdict from the fixed set, a quality score and findings with CF IDs and P0 to P3 severities, usually with Dutch replacement text, for example for a title not in sentence case, an H1 in the body, "klik hier" link text or mixed *je* and *u*. Add the brief and sources: without them the verdict is often INSUFFICIENTLY VERIFIABLE.

**4. Apply review findings**
- **Prompt:** `{{cmd}} Apply findings CF-003 and CF-005 to this draft: <draft and findings>`
- **Needs:** chat only.
- **Expected result:** the revised Dutch page and a revision log that maps each CF ID to the change made, or explains why a finding was not applied.

**5. Run the full chain from brief to publication-ready**
- **Prompt:** `{{cmd}} Write and review a process description (procesbeschrijving) of our release process, ready for publication: <sources>`
- **Needs:** chat for writing; a host with subagents (Claude Code) for the independent review, otherwise a marked self-review; for publication, see use case 10.
- **Expected result:** a brief, the draft, an independent review (a separate subagent in Claude Code; in chat a clearly marked self-review), at most two revision rounds and the publication checklist. The status moves only as far as the checks allow. Nothing is published without your explicit yes.

**6. Update an existing page**
- **Prompt:** `{{cmd}} Update this page for the new manager approval step: <current page and the change>`
- **Needs:** chat only.
- **Expected result:** the updated Dutch page with the rest of the content preserved, and a short list of what changed and what you must confirm. Through a connector, it first checks for an unpublished draft; if there is one, or it cannot tell, it gives you the change to apply in the editor instead of updating through the API.

**7. Write a Dutch page from English sources**
- **Prompt:** `{{cmd}} Write a Dutch troubleshooting page from this English incident summary: <paste>`
- **Needs:** chat only.
- **Expected result:** professional Dutch content. Literal UI labels, error messages, field names and quotes stay in their original language, in monospace or quotation marks.

**8. Keep sensitive data out of the page**
- **Prompt:** `{{cmd}} Write a troubleshooting page from this log: <log with host names, IP addresses, customer IDs>`
- **Needs:** chat only.
- **Expected result:** host names, IP addresses, tokens and customer data replaced with placeholders such as `{klant-id}`, unless your brief explicitly requires them and the classification allows it.

**9. Re-review a revised page**
- **Prompt:** `{{cmd}} Re-review version 2 of this page: <page and revision log>`
- **Needs:** chat only; an independent re-review of a draft written in the same conversation needs a host with subagents (Claude Code).
- **Expected result:** a re-review at the depth the previous verdict calls for (only the open findings after minor corrections, a full review after REVISION REQUIRED), with a new verdict and the open findings. If the same blocker survives two revision rounds, it stops and names the decision or source the content owner must provide.

**10. Publish a reviewed page**
- **Prompt:** `{{cmd}} Publish this page (verdict PUBLICATION-READY) to space QA under 'Runbooks'.`
- **Needs:** a Confluence connector or API access, and your explicit consent in this conversation.
- **Expected result:** it checks the status and asks for one explicit consent that names the space, parent page, restrictions and action. On Confluence Cloud a new page is published unless it is created as a draft, so a page that needs restrictions is created as a draft first, restricted and read back, and only then published with your consent. It reports only the checks it actually ran (rendering, links, macros, permissions). If the tool cannot create a draft or set restrictions, or there is no connector, you get paste-ready content.

## 8. Coming from the earlier names
- Names: skill `confluence-content` is now `wiki-pages` (the earlier private packages had no plugin for it); the command is `/wiki-pages:wiki-pages` (plugin) or `/wiki-pages` (skill copy). The behaviour of the skill did not change in the rename (its line continues at {{skill_version}}).
{{#if combined,single}}
- **Claude Code:** if you extracted the earlier `confluence-content` skill ZIP into `~/.claude/skills/confluence-content/` (or a project's `.claude/skills/`), delete that folder before you install the plugin. If you uploaded it to claude.ai, delete it there too.
{{/if}}
{{#if skill}}
- **claude.ai:** a skill uploaded under the old name is not replaced by the new one. In **Plugins > Your plugins**, open the `confluence-content` skill, open its menu and choose **Delete**, then upload `{{skill_zip}}` as in section 2.
- **Claude Code local copy:** delete the old `confluence-content/` folder from `~/.claude/skills/` (or the project's `.claude/skills/`), then install the plugin or the new zip.
{{/if}}

## 9. Support
LTS line 1.2.x, supported for 12 months from 2026-11-17; plugin {{version}}. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## 10. Licence
{{#if combined,single}}
Apache License 2.0 (`LICENSE.txt` in the plugin folder). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the plugin's `skills/wiki-pages/` folder has the details.
{{/if}}
{{#if skill}}
Apache License 2.0 (`LICENSE.txt` in the zip). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the zip has the details.
{{/if}}
