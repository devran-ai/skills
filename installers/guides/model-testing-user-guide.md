{{#if combined,single}}
# model-testing: User Guide ({{skill_version}} LTS, plugin {{version}})
{{/if}}
{{#if skill}}
# model-testing: User Guide ({{skill_version}} LTS)
{{/if}}

A Claude skill for Tricentis Tosca Commander, independent of Tricentis GmbH. It explains failed runs, errors and pasted logs, reviews Modules, writes TestCases and TCPs, and runs ExecutionLists, choosing the Tosca MCP server, TCShell or TCAPI as the task needs. It does the work you ask for itself; your Tosca rights and Claude's permission prompts are the controls. Not for Tosca Cloud.

{{#if combined}}
This is the Claude Code plugin `model-testing` of the Devran set, installed with the `devran-install` package. The combined guide `devran-user-guide.md` is next to this file.

{{/if}}
{{#if single}}
This is the Claude Code plugin `model-testing` of the Devran set, installed with its own package, `model-testing-install`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.

{{/if}}
## 1. Before you start
{{#if combined,single}}
- [ ] Claude Code (terminal, IDE or the Code tab of Claude Desktop). For claude.ai or Claude Desktop chat, use the skill ZIP instead (section 2).
{{/if}}
{{#if skill}}
- [ ] A Claude plan with skills (claude.ai or Claude Desktop), or Claude Code.
{{/if}}
- [ ] For analysis only: nothing else. Paste logs, errors or exports (without passwords or client data).
- [ ] For live work: Claude on the Windows machine where Tosca Commander 2026.1 runs (client Patch 1 or later for MCP; Patch 2 recommended). TCShell and TCAPI need Claude Code there.
{{#if combined,single}}
- [ ] If you uploaded the `model-testing` skill ZIP to claude.ai: remove it there, or skip this plugin. Using both routes answers the same requests twice.
{{/if}}
{{#if skill}}
- [ ] In Claude Code you can install the `model-testing` plugin (from the `devran-install` package) instead of the skill zip: same skill, one installer. Use one route only.
{{/if}}
- [ ] Do not install it next to the Tricentis mcp-skills `commander-mcp` skill: two Tosca skills give mixed rules.

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `devran-install` package that this guide came with. One installer handles all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh model-testing`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 model-testing`.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `model-testing-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
{{#if skill}}
Use one route per skill: the claude.ai upload below, the `model-testing` plugin from the `devran-install` package (Claude Code only), or a local copy. Two routes load the skill twice.
{{/if}}
{{#if combined,single}}
- [ ] Restart Claude.
- [ ] Check: `claude plugin list` shows `model-testing@devran` with version {{version}} and the Status line enabled; typing `{{cmd}}` offers the skill.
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
- [ ] Click **Upload**. The page confirms "model-testing is added and ready to use".
- [ ] If the page asks "Replace existing plugin?", replace it only when the existing one is an older version of the same skill.
- [ ] Check that only one `model-testing` skill is listed, then start a new chat.
{{/if}}

{{#if combined,single}}
**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. This removes the `devran` marketplace and all Devran plugins together, deletes their saved data, and keeps the files as `devran.removed-*` folders until you delete them.
{{/if}}
{{#if skill}}
**Claude Code**
- Recommended: install the `model-testing` plugin from the `devran-install` package (it has its own guide); it uses the command `/model-testing:model-testing`.
- Or install a local copy:
  - macOS or Linux: `unzip {{skill_zip}} -d ~/.claude/skills/`
  - Windows (PowerShell): `Expand-Archive {{skill_zip}} -DestinationPath "$env:USERPROFILE\.claude\skills"`
  - For one project only, extract into the project's `.claude/skills/` folder instead.
- Then start a new session. Use one route, not both: two copies load the skill twice.
{{/if}}

{{#if combined,single}}
**claude.ai or Claude Desktop chat:** upload the separate skill ZIP `{{skill_zip}}` (upload steps: the skill guide that comes with the skill ZIPs). Live Tosca work needs Claude on the Windows machine where Tosca Commander runs.

{{/if}}
{{#if skill}}
**Team or Enterprise:** an owner enables code execution and skills in **Organization settings > Plugins & skills**, **Policy** tab; if skill sharing is on, the maintainer can share the skill instead of sending the ZIP. Updates are manual: get the new ZIP and upload it.

**Update:** upload the new zip (claude.ai; or **Upload new version** in the skill's menu) or replace the `model-testing/` folder (Claude Code local copy), then check that only one `model-testing` skill is listed. **Remove:** in **Plugins > Your plugins**, open the skill, then its menu, then **Delete**; or delete the `model-testing/` folder.

**Verify the download:** compare `shasum -a 256 {{skill_zip}}` (macOS) or `Get-FileHash {{skill_zip}} -Algorithm SHA256` (Windows) with the line in `SHA256SUMS.txt`.

The Claude API is separate: skills uploaded on claude.ai are not available there.

{{/if}}
## 3. First use
- **Start every request with `{{cmd}}`** so that Claude uses the skill; a plain request may not load it, especially a short question Claude thinks it can answer itself. If the slash form is not offered, start with "Use the model-testing skill:".
- **`{{cmd}} help`** gives a short getting-started answer without a live call.
- To check that the skill was used, look at the activity shown with the answer (in Claude Code, the Skill call).
- **`{{cmd}} setup`** connects the Tosca MCP server and checks TCShell and TCAPI, doing the steps it can do itself; you sign in where needed.
- **Your request is the go-ahead.** It finds IDs, reads logs and results, makes the change, saves when your request implies it, runs the tests and checks the result. It shows a plan first only when you ask, or when the work is large or the target unclear. Before switching from MCP to TCShell or TCAPI it asks once whether to save unsaved changes.
- **Language.** English by default, with Tricentis' exact terms (TestCase, ExecutionList, TCP); another language when you ask for it.
- **Status words.** It keeps *done*, *saved*, *run* and *verified* apart and says what was persisted.

## 4. Connections
**Where it works**

| Where you run Claude | Pasted logs and exports | Tosca MCP | TCShell and TCAPI |
|---|---|---|---|
| claude.ai | Yes | No | No |
| Claude Desktop chat, on the Tosca machine | Yes | Yes (official example) | No |
| Claude Desktop Code tab, on the Tosca machine | Yes | Yes | Yes |
| Claude Code, on the Tosca machine | Yes | Yes (official example) | Yes |
| Any other machine, for example a Mac with Tosca on a VM | Yes | Not supported: the MCP address is `localhost`. Run Claude on the Tosca machine | No |

**Before you set up**
- [ ] Tosca client (Commander) 2026.1 Patch 1 or later. MCP is a Commander add-in, so it depends on the **client** patch. Below Patch 1 there is no MCP: patch the client, or use pasted analysis.
- [ ] Prefer Patch 2. The add-in is then on by default, Data Integrity has the "Allow AI queries" setting, and MCP fixes are included.
- [ ] Client and Tosca Server are patched separately: [client patch notes](https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/patch_notes_testsuite.htm), [Tosca Server patch notes](https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/patch_notes_server.htm).

**Set up.** Run `{{cmd}} setup`: it does the steps it can do itself and tells you the rest: the MCP add-in enabled, the `MCP_LOCAL_AUTH_TOKEN` environment variable on Windows, and an MCP connection in Claude. TCShell and TCAPI need Claude Code on the Windows machine where Tosca runs.

**If it does not work, check in this order and stop at the first failure**
1. **Same machine:** Claude runs where Commander runs.
2. **Commander:** open, with the workspace loaded (official).
3. **Client patch:** Patch 1 or later.
4. **Add-in:** Project > Options > McpServerAddin is enabled, on a free port (official).
5. **Token:** in PowerShell, `if ($env:MCP_LOCAL_AUTH_TOKEN) {'set'} else {'missing'}`. This does not print the value. After setting the variable, restart Commander and Claude.
6. **Address:** ends in `/mcp` (observed; the official Claude Code example omits it).
7. **Windows quoting:** if your shell rejects the quoted JSON in `claude mcp add-json`, try another Windows shell. Quoting rules differ by shell.

**Optional (Claude Code):** allow rules that reduce permission prompts for this skill's tools are in `references/claude-code-permissions.md` inside the package.

## 5. Limits
- Verified live on Tosca Commander 2026.1.2: analysis of pasted material and read-only MCP work. Writes, runs, TCShell and TCAPI follow Tricentis' documented interfaces; run them first on a test workspace.
- ExecutionList runs: Tricentis documents that the MCP tool `execute_test_suite` runs TestCases only. On Patch 1, Commander's own Run task ran a list, and Commander answered no MCP call until the run ended; not re-checked on Patch 2.
- The MCP route needs Claude on the Tosca machine (the server listens on `localhost`).
- Never repeats password, token or secret values; it uses another identity or endpoint only when you ask, never to get around an access refusal.
- Automatic loading without `{{cmd}}` is not guaranteed.

## 6. Troubleshooting
Work through "If it does not work" in section 4 first. Also:
- **The answer ignores Tosca terms or tools:** the skill was probably not loaded. Start with `{{cmd}}`.
- **MCP calls hang during a run:** Commander answers no MCP call while an ExecutionList runs; wait for the run to end.
- **TCShell script blocked by the execution policy:** the skill reports it; ask your administrator, or run the work through MCP.
- **The skill is listed twice:** it is installed both as a plugin and as an uploaded or local skill, or the earlier `tosca` skill or `tosca-companion` plugin is still installed (section 8). Keep one.

## 7. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

The expected results for live writes, runs, saves and path switching describe what the skill does along Tricentis' documented interfaces; run them first on a test workspace (section 5).

**1. Diagnose a failure from a pasted log**
- **Prompt:** `{{cmd}} Why did this TestCase fail? Log: <paste>`
- **Needs:** chat only.
- **Expected result:** the observation, hypotheses with confidence, what was not verified, and the first check that tells the hypotheses apart. With a live connection it can also read the current log itself.

**2. Get an overview of a workspace**
- **Prompt:** `{{cmd}} Give me an overview of the open workspace.`
- **Needs:** Tosca MCP connection (read only).
- **Expected result:** workspace name, mode (single or multi user) and user, plus the main folders and object counts. Nothing is changed.

**3. Explain a TestCase**
- **Prompt:** `{{cmd}} Explain what the TestCase 'Login - valid user' does.`
- **Needs:** Tosca MCP connection (read only).
- **Expected result:** the steps, values and Modules used, in plain words. Password values are named, never repeated.

**4. Bring new tests into Tosca in the recommended order**
- **Prompt:** `{{cmd}} I'm new to Tosca. Here are our requirements for the payments app; help me bring them into Tosca.`
- **Needs:** chat to plan; Tosca MCP connection to build.
- **Expected result:** guidance in Tricentis' recommended order: Requirements, TestCase-Design (optional), Scan Modules, TestCases, Configurations (optional), Execute. It starts from what already exists in the workspace and builds phase by phase. It starts XScan through Tosca when you ask for a scan; the scan itself is interactive in XScan.

**5. Turn a user story into TestCases**
- **Prompt:** `{{cmd}} Create TestCases for this user story in folder 'Work in progress/Payments': <story and acceptance criteria>`
- **Needs:** Tosca MCP connection.
- **Expected result:** each acceptance criterion mapped to TestCases, reused Modules and the Module gaps listed, and the TestCases with steps, values and expected results. It creates them, saves, runs a ScratchBook validation, links the TestCases to the Requirement and reports coverage per criterion.

**6. Find out why the latest run failed**
- **Prompt:** `{{cmd}} Why did the last run of ExecutionList 'Regression - Payments' fail?`
- **Needs:** Tosca MCP connection, or an export you paste.
- **Expected result:** the run located and how many entries it covered (for example 2 of 20 after a partial rerun); only that run's failing TestCases with their failing step and message, never a failure from an older run; the likely cause with confidence (test data, environment, locator or product defect) and a suggested action.

**7. Compare two runs**
- **Prompt:** `{{cmd}} Compare the last two runs of 'Regression - Payments'.`
- **Needs:** Tosca MCP connection, or an export you paste.
- **Expected result:** TestCases grouped as newly failing, newly passing, still failing, still passing, unmatched and newly recovered. Only the newly failing ones are expanded. A single test flipping on the same step is a flake candidate; a cluster on one step or message points to one systemic cause.

**8. Fix a failing TestCase and validate it**
- **Prompt:** `{{cmd}} TestCase 'Order - submit' fails because the expected status text changed to 'Submitted'. Fix and validate it.`
- **Needs:** Tosca MCP connection.
- **Expected result:** the cause confirmed from the current value and log, then it checks out, changes the value with `set_attribute`, saves, runs the TestCase in the ScratchBook and reports the result. If it still fails, it tries the next likely cause and reports what it tried. A real product defect is reported, never hidden by changing the expected value. A changed UI locator is reported as Module maintenance (XScan).

**9. Change a TCP**
- **Prompt:** `{{cmd}} Set the BaseUrl TCP on configuration 'Test env' to https://staging.example.test.`
- **Needs:** Tosca MCP connection; Claude Code on the Tosca machine for the TCAPI route.
- **Expected result:** it reads the configuration's full TCP list, sends it back with only BaseUrl changed (the tool replaces the whole set), reads it back and reports what changed. Password values are never repeated.

**10. Run an ExecutionList**
- **Prompt:** `{{cmd}} Run ExecutionList 'Regression - Payments' and report the results.`
- **Needs:** Tosca MCP connection, or Claude Code on the Windows machine for a headless run.
- **Expected result:** it runs the list through MCP while Commander is open, or headless with TCShell when Commander is closed (it closes Commander itself when nothing is unsaved, and asks once if something is). It checks the target inside the run, waits for the result and reports Passed, Failed and not executed counts with the failing steps.

More prompts: `{{cmd}} Which Modules are unused?` (read-only TCShell scan; Claude Code on the Tosca machine with Commander closed; reports candidates), `{{cmd}} Export an inventory of folder <Y> for migration` (CSV; password values are never written), `{{cmd}} Compare table Customers between our two staging databases` (Data Integrity licence needed; builds, saves and runs a comparison in Tosca).

### What the skill adds over the plain Tosca tools

The Tosca MCP tools let Claude act in the workspace. The skill describes which tool to use, in which order and with which checks. With the same permissions, standard Claude can complete many Tosca tasks too.

| Topic | Standard Claude Desktop + Tosca tools | Same tools + the model-testing skill |
|---|---|---|
| Simple read-only work | For a clear question such as "What does this TestCase do?", a short prompt can be enough. Less to install and maintain. | Reads what the question needs and answers with the result first. |
| Failure analysis | Can quickly list possible causes of an error such as "No matching tab was found". Asking it to read the log, and which evidence would confirm the cause, is up to you. | Reads the current execution log itself, gives the likely cause and fixes it when you ask. |
| Choosing MCP, TCAPI or TCShell | You name a tool, or leave the choice to Claude. More flexible for unusual work. | Picks the path that fits: MCP while Commander is open, TCShell or TCAPI when it is closed. It handles the switch itself without losing unsaved work. |
| Changing and running TestCases | You describe the right target, the approval steps and the check after the change in your prompt. | Finds the target, makes the change, saves and runs when you ask, and checks the result. No extra approval rounds. |
| Password TCPs and sensitive data | User rights and server permissions apply. You can add in the prompt which reads are off limits. | Reads what the task needs; never repeats password, token or secret values in answers. Access control comes from Tosca and your permissions. |
| Repeatability and maintenance | Lighter for one-off work. A team standard can be shared as a common prompt. | Shares the same workflow as a versioned package. Needs an update when the Tosca version or tool behaviour changes. Loading without the command is not guaranteed; start requests with `{{cmd}}`. |

**Setup difference.** Tricentis gives an example for connecting the Tosca MCP Server directly to Claude Desktop ([Connect the Tosca MCP Server, Example 2: Claude Desktop](https://docs.tricentis.com/tosca-2026.1/en-us/content/mcp/connect_mcp_server.htm)). TCAPI and TCShell are separate paths: connecting Desktop chat to MCP does not by itself let Claude run commands or TCAPI code on Windows. That needs a suitable execution environment on the Windows side, such as Claude Code on the Tosca machine, or a tool that offers those operations. The skill does not add this access either (see `INSTALL.md` in the skill package).

**When to use which.** For a one-off error explanation or a read-only review, starting with standard Claude is reasonable. For changes, TCPs, bulk work, check-ins or test runs, use the skill. The main gain is that it does the whole task with the right Tosca path, so you do not have to describe the steps.

**Not benchmarked.** No claim is made about success rate, speed or cost against Claude without the skill.

## 8. Coming from the earlier names
{{#if combined,single}}
- Names: skill `tosca` is now `model-testing`; the plugin `tosca-companion` is now `model-testing`; the command is `/model-testing:model-testing` (plugin) or `/model-testing` (skill copy). The behaviour of the skill did not change in the rename.
{{/if}}
{{#if skill}}
- Names: skill `tosca` is now `model-testing`; the plugin `tosca-companion` is now `model-testing`; the command is `/model-testing:model-testing` (plugin) or `/model-testing` (skill copy). The behaviour of the skill did not change in the rename.
- **claude.ai:** a skill uploaded under the old name is not replaced by the new one. In **Plugins > Your plugins**, open the `tosca` skill, open its menu and choose **Delete**, then upload `{{skill_zip}}` as in section 2.
- **Claude Code local copy:** delete the old `tosca/` folder from `~/.claude/skills/` (or the project's `.claude/skills/`), then install the plugin or the new zip.
{{/if}}
- **Claude Code plugin `tosca-companion@qa-tosca`:** it and `model-testing@devran` answer the same requests, so with both installed Claude sees the same skill twice. The `devran-install` installer only warns; it never removes the old plugin. To remove it, run the old package's installer in its `tosca-companion-install` folder: Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. Without that package: `claude plugin uninstall tosca-companion@qa-tosca`, then `claude plugin marketplace remove qa-tosca`.

## 9. Support
LTS line 2.1.x, supported for 12 months from 2026-11-17; plugin {{version}}. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## 10. Licence
{{#if combined,single}}
Apache License 2.0 (`LICENSE.txt` in the plugin folder). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the plugin's `skills/model-testing/` folder has the details.
{{/if}}
{{#if skill}}
Apache License 2.0 (`LICENSE.txt` in the zip). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the zip has the details.
{{/if}}
