{{#if combined,single}}
# casework: User Guide ({{skill_version}} LTS, plugin {{version}})
{{/if}}
{{#if skill}}
# casework: User Guide ({{skill_version}} LTS)
{{/if}}

A Claude skill for Pega Infinity, independent of Pegasystems Inc. It designs case types and user stories, builds and fixes rules, writes and runs PegaUnit tests, and analyses logs and results. Design and analysis work anywhere; live work uses Pega's own Infinity Authoring plugin (`infinity-authoring`) in Claude Code. It does the work you ask for itself; your Pega access, Pega's branches and ChangeRequests, and Claude's permission prompts are the controls.

{{#if combined}}
This is the Claude Code plugin `casework` of the Devran set, installed with the `devran-install` package. The combined guide `devran-user-guide.md` is next to this file.

{{/if}}
{{#if single}}
This is the Claude Code plugin `casework` of the Devran set, installed with its own package, `casework-install`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.

{{/if}}
## 1. Before you start
{{#if combined,single}}
- [ ] Claude Code (terminal, IDE or the Code tab of Claude Desktop). For claude.ai or Claude Desktop chat, use the skill ZIP instead (section 2).
{{/if}}
{{#if skill}}
- [ ] A Claude plan with skills (claude.ai or Claude Desktop), or Claude Code.
{{/if}}
- [ ] For design and analysis: nothing else. Paste rules, logs or results (without passwords or client data).
- [ ] For live work: Claude Code with Pega's `infinity-authoring` plugin, Pega Infinity 26.1 or later (section 4).
{{#if combined,single}}
- [ ] If you uploaded the `casework` skill ZIP to claude.ai: remove it there, or skip this plugin. Using both routes answers the same requests twice.
{{/if}}
{{#if skill}}
- [ ] In Claude Code you can install the `casework` plugin (from the `devran-install` package) instead of the skill zip: same skill, one installer. Use one route only.
{{/if}}
- [ ] If you have the older `pega-design`, `pega-development` or `pega-quality` skills, delete them: `casework` replaces them, and their names differ, so an upload does not remove them. The earlier `pega` skill and `pega-companion` plugin: see section 8.

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `devran-install` package that this guide came with. One installer handles all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh casework`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 casework`.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `casework-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
{{#if skill}}
Use one route per skill: the claude.ai upload below, the `casework` plugin from the `devran-install` package (Claude Code only), or a local copy. Two routes load the skill twice.
{{/if}}
{{#if combined,single}}
- [ ] Restart Claude.
- [ ] Check: `claude plugin list` shows `casework@devran` with version {{version}} and the Status line enabled; typing `{{cmd}}` offers the skill.
- [ ] `casework` needs Pega's `infinity-authoring` plugin (section 4). If it is missing, the installer still installs `casework`, prints a note, and `claude plugin list` shows `casework@devran` as failed to load with `Dependency "infinity-authoring@Pega" is not installed` until you install Pega's plugin and restart Claude. The other plugins are not affected.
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
- [ ] Click **Upload**. The page confirms "casework is added and ready to use".
- [ ] If the page asks "Replace existing plugin?", replace it only when the existing one is an older version of the same skill.
- [ ] Check that only one `casework` skill is listed, then start a new chat.
{{/if}}

{{#if combined,single}}
**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. This removes the `devran` marketplace and all Devran plugins together, deletes their saved data, and keeps the files as `devran.removed-*` folders until you delete them.
{{/if}}
{{#if skill}}
**Claude Code**
- Recommended: install the `casework` plugin from the `devran-install` package (it has its own guide); it uses the command `/casework:casework`.
- Or install a local copy:
  - macOS or Linux: `unzip {{skill_zip}} -d ~/.claude/skills/`
  - Windows (PowerShell): `Expand-Archive {{skill_zip}} -DestinationPath "$env:USERPROFILE\.claude\skills"`
  - For one project only, extract into the project's `.claude/skills/` folder instead.
- Then start a new session. Use one route, not both: two copies load the skill twice.
{{/if}}

{{#if combined,single}}
**claude.ai or Claude Desktop chat:** upload the separate skill ZIP `{{skill_zip}}` (upload steps: the skill guide that comes with the skill ZIPs); live Pega work needs Claude Code.

{{/if}}
{{#if skill}}
**Team or Enterprise:** an owner enables code execution and skills in **Organization settings > Plugins & skills**, **Policy** tab; if skill sharing is on, the maintainer can share the skill instead of sending the ZIP. Updates are manual: get the new ZIP and upload it.

**Update:** upload the new zip (claude.ai; or **Upload new version** in the skill's menu) or replace the `casework/` folder (Claude Code local copy), then check that only one `casework` skill is listed. **Remove:** in **Plugins > Your plugins**, open the skill, then its menu, then **Delete**; or delete the `casework/` folder.

**Verify the download:** compare `shasum -a 256 {{skill_zip}}` (macOS) or `Get-FileHash {{skill_zip}} -Algorithm SHA256` (Windows) with the line in `SHA256SUMS.txt`.

The Claude API is separate: skills uploaded on claude.ai are not available there.

{{/if}}
## 3. First use
- **Start every request with `{{cmd}}`** so that Claude uses the skill; a plain request may not load it, especially a short question Claude thinks it can answer itself. If the slash form is not offered, start with "Use the casework skill:".
- **`{{cmd}} help`** gives a short answer: what works here and five requests to try.
- To check that the skill was used, look at the activity shown with the answer (in Claude Code, the Skill call).
- **`{{cmd}} setup`** checks the Infinity Authoring connection and which Pega environment it reaches, doing the steps it can do itself; you sign in where needed.
- **Your request is the go-ahead.** It finds IDs, reads rules, logs and results, makes the change in a branch as Pega's authoring flow describes, runs the tests and checks the result. It shows a plan first only when you ask, or when the work is large or the target unclear. Before the first write it confirms which environment the tools reach, and every result names the target (host, application, branch). It never approves a ChangeRequest on its own.
- **Language.** English by default, with Pega's exact terms (case type, data transform, PegaUnit test case); another language when you ask for it.
- **Status words.** *proposed* (nothing written), *prepared* (a plan or test design outside Pega), *applied* (written and read back), *tested* (tests ran, with counts), *verified* (evidence links the tests and their assertions to the requirement on this environment).

## 4. Connections
**Where it works**

| Where you run Claude | Design and pasted material | Live Pega work |
|---|---|---|
| claude.ai | Yes | No: the plugin runs in Claude Code |
| Claude Desktop, chat | Yes | No: the plugin runs in Claude Code |
| Claude Code, terminal | Yes | Yes (official route) |
| Claude Desktop, Code tab | Yes | Reads tried on macOS; Pega's README does not name this route |

**Before you install** (official, [plugin README](https://github.com/pegasystems/infinity-ai-plugins))
- [ ] Pega Infinity 26.1 or later. For 25.1.3+ or 24.2.5+, contact Pega Support first.
- [ ] Node.js 22.14 or later: `node --version`
- [ ] Java 17 or later: `java -version`
- [ ] Access to npm and GitHub for the first start, which downloads about 40 MB.
- [ ] No Node.js? Use the Java-only route in Pega's README. The server then has another name, so the permission rules in `references/claude-code-permissions.md` need that name too.
- [ ] `claude` not found? Install Claude Code from https://code.claude.com/docs/en/setup.

**New install**
```bash
claude plugin marketplace add https://github.com/pegasystems/infinity-ai-plugins.git
```
```bash
claude plugin install infinity-authoring@Pega
```

**Installed under the old name?** The plugin was renamed from `pega-infinity-authoring`. Pega's README says to uninstall and reinstall. Check with `claude plugin list`, then remove the old one and run the new install above:
```bash
claude plugin uninstall pega-infinity-authoring@Pega
```

**Update an existing install** (official), then run `/reload-plugins` or start a new session:
```bash
claude plugin marketplace update Pega
```
```bash
claude plugin update infinity-authoring@Pega
```

**Download ahead of the first start** (official). The first start downloads the server and can time out. Use the version that `claude plugin list` shows:
```bash
npx -y --package=@pega/infinity-authoring-plugin@<version> infinity-authoring-plugin prefetch
```

**Configure.** In a new session, ask Claude to run `pega-setup` and give:
- the base URL, without `/prweb`;
- the Infinity version folder, `24-2`, `25-1` or `26-1`. It must match your system's version. If you leave it out, the plugin uses `26-1` whatever your system runs (official);
- the OAuth client ID, if required.

Before the first write the skill gathers evidence of which environment the tools reach (evidence, not proof) and shows the target (host, application, branch) in every change or test result. To switch to another Pega instance, ask Claude: it changes `pega_base_url` in the config file that takes effect, keeps your other settings and a backup, and then asks you to restart Claude or run `/reload-plugins` (Claude can't run that command itself) and to sign in. The Pega server reads only the user file `~/.infinity-rules-mcp/config.json` and the one file named by `INFINITY_RULES_MCP_CONFIG_FILE`, which wins key by key. A per-project `.infinity-rules-mcp/config.json` therefore counts only when `<project>/.claude/settings.local.json` sets that variable; the skill shows you that entry first and adds it only after your OK. The `pega-setup` skill of Pega's plugin always writes the user file, never a project file. Keep `.infinity-rules-mcp/` out of git: it can also hold the server's sign-in session file.

**If it does not work, check in this order and stop at the first failure**
1. **Plugin:** `claude plugin list` shows `infinity-authoring@Pega`, enabled, on the current version.
2. **Prerequisites:** Node.js and Java as above.
3. **Timeout or "still connecting" on the first start:** this is usually the download. Run the `prefetch` command, then `/reload-plugins`. If it still times out, set `MCP_TIMEOUT` (for example `120000`) in the `env` section of your Claude settings (official variable).
4. **"Filename too long" when adding the marketplace (Windows):** run `git config --system core.longpaths true` (official).
5. **Tools missing after a config change:** run `/reload-plugins`, and check that `pega_infinity_version` is a supported folder.
6. **Connection refused:** the base URL is the environment root, and the environment is reachable from this machine.
7. **Authentication failed:** check the base URL and client ID. An old config may hold another environment's values, and non-empty values in `config.json` take priority over the `/plugin` screen (official).
8. **Config not loading:** check that `config.json` is valid JSON. Open it in your own editor; do not paste it into a chat.

**If `pega-setup` says `permissions: check chmod 600`**, verify the file's permissions on your own system. The check uses a Linux form of `stat`, so on macOS it reports this whatever the permissions are. On Windows the same check may also not apply. The commands below show permissions only, never the contents.
- **macOS:** `stat -f '%Lp' ~/.infinity-rules-mcp/config.json` should print `600` (tested). If not: `chmod 600 ~/.infinity-rules-mcp/config.json`
- **Linux:** `stat -c '%a' ~/.infinity-rules-mcp/config.json` should print `600`. If not, use the same `chmod`.
- **Windows PowerShell:** `icacls "$env:USERPROFILE\.infinity-rules-mcp\config.json"` should list only your account, `SYSTEM` and `Administrators`. If it also lists `Everyone`, `Users` or `Authenticated Users`, restrict it with `icacls "$env:USERPROFILE\.infinity-rules-mcp\config.json" /inheritance:r /grant:r "${env:USERNAME}:F"`, then run the check again. Standard Windows commands, not yet tested here.

**Optional (Claude Code):** allow rules that reduce permission prompts for this skill's tools are in `references/claude-code-permissions.md` inside the package.

## 5. Limits
- Verified live on one Pega Infinity 26.1.2 lab with plugin 0.2.4: reads, branch writes, PegaUnit runs and cases. Instance switching, 24.2 and 25.1 are not verified; try them first in a test environment.
- Client work: what the skill reads (rules, cases, logs) goes to the AI service of your session. Use it on a client environment only when the client agreed to that.
- The environment check reads the config files the server can read (the user file, and a project file only when `INFINITY_RULES_MCP_CONFIG_FILE` points to it) and the latest server start in a log all sessions share. It is evidence of the target, not proof of which server this session uses; it is strongest right after a reload.
- Never repeats password, token or client-secret values.
- Automatic loading without `{{cmd}}` is not guaranteed.

## 6. Troubleshooting
Work through "If it does not work" in section 4 first. Also:
- **Pega calls go to the wrong environment:** a project-level `.infinity-rules-mcp/config.json` has no effect unless `<project>/.claude/settings.local.json` sets `INFINITY_RULES_MCP_CONFIG_FILE` to it (then it wins over the user file, key by key). Ask Claude to switch the instance and to check which file is active, then restart Claude or run `/reload-plugins` and sign in. `pega-setup` always writes the user file.
- **Port 8888 is in use:** another Claude session may run the Pega server. Ask Claude to check the port owner; it stops only a leftover process, never a running session's server.
- **The answer ignores Pega terms or tools:** the skill was probably not loaded. Start with `{{cmd}}`.
- **The skill is listed twice:** it is installed both as a plugin and as an uploaded or local skill, or the earlier `pega` skill or `pega-companion` plugin is still installed (section 8). Keep one.

## 7. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

The expected results for live writes, test runs and instance switching describe what the skill does along Pega's documented authoring flow; run them first in a test environment (section 5).

**1. Design a case type from scratch**
- **Prompt:** `{{cmd}} Draft the case lifecycle, personas and user stories with acceptance criteria for a home insurance claim.`
- **Needs:** chat only.
- **Expected result:** the business outcome and Microjourney, stages and steps, personas, data objects and integrations, and user stories whose acceptance criteria each have a checkable expected result. Open questions come with an owner. Nothing is written to Pega.

**2. Choose how an AI client connects to Pega**
- **Prompt:** `{{cmd}} Our customer chatbot must create and track claims in Pega Infinity 25.1. Should we use Service MCP or the DX API?`
- **Needs:** chat only.
- **Expected result:** a recommended method and one alternative, why, what each needs (version, OAuth client, rules), and what the choice does not prove. Announcements and community posts are dated and labelled, not treated as proof of what your environment has.

**3. Diagnose a rule defect from an export**
- **Prompt:** `{{cmd}} Why does decision table EligibilityCheck approve a 17-year-old? Requirement RQ-1 says 18 or older. Export: <paste>`
- **Needs:** chat only.
- **Expected result:** the most likely cause with its confidence (for example row 1 uses `Age >= 17`), what an export cannot show (other versions, circumstancing, rule resolution), an impact list (rules to change, rules affected, tests to run) and the fix with status `proposed`. No Pega tool is called.

**4. Fix a rule live and run its tests**
- **Prompt:** `{{cmd}} In application LoanApp, fix EligibilityCheck in branch QA_ELIG so that applicants must be 18 or older, and run the PegaUnit tests.`
- **Needs:** Claude Code with the Pega Infinity Authoring plugin.
- **Expected result:** it gathers evidence of which environment the tools reach, loads Pega's authoring guide for your version, changes the rule the way that guide describes (branch or ChangeRequest), reads it back and reports any warnings. It then runs the PegaUnit tests and reports counts per result, the tests that ran and those that did not. The result names the target (host, application, branch). It does not ask you for versions or values it can read itself.

**5. Switch to another Pega instance**
- **Prompt:** `{{cmd}} Switch the plugin to our new lab at <base URL> and list the applications there.`
- **Needs:** Claude Code with the plugin.
- **Expected result:** for this project it writes `pega_base_url` to `<project>/.infinity-rules-mcp/config.json` and shows you the `settings.local.json` entry (`INFINITY_RULES_MCP_CONFIG_FILE` pointing to that file) that makes the server read it; it merges the entry only after your OK. Your user-wide config changes only if you ask for a new default for all projects. It keeps other settings and shows no values, then asks you to restart Claude or run `/reload-plugins` and to sign in. It suggests excluding `.infinity-rules-mcp/` from git. If the sign-in fails because the callback port is busy, it identifies the process first: a Pega server whose session has ended is stopped; a server of an active session or any other process is reported. Then it lists the applications.

**6. Find coverage gaps**
- **Prompt:** `{{cmd}} Which requirements of the Loan Request case type have no tests? <paste the requirements and the test list, or say that you want a live read>`
- **Needs:** pasted requirements and test list, or a live connection (read only).
- **Expected result:** a coverage matrix, for example "3 of 8 requirements have no test", with the right test layer for each gap: PegaUnit for rule logic, DX API or Application Tests for case behaviour, an external UI tool for screens.

**7. Generate PegaUnit tests from acceptance criteria**
- **Prompt:** `{{cmd}} Write PegaUnit tests for decision table EligibilityCheck from the acceptance criteria of RQ-2: <paste>`
- **Needs:** chat for the test design; Claude Code with the plugin to create them.
- **Expected result:** test cases at the requirement's boundaries (for example age 17/18, income 1499.99/1500), with expected results taken from the requirement, not from the current table. Live, it creates them in the branch you name and runs them.

**8. Analyse failed test results**
- **Prompt:** `{{cmd}} Analyse these failed PegaUnit results against the requirements: <paste>`
- **Needs:** chat only.
- **Expected result:** for each failure: expected value, actual value, requirement, and likely cause with confidence (implementation defect, test defect, data, environment or access). Zero tests found is `blocked`, never a pass. It never changes an expected value to make a test pass.

**9. Create API test data with side effects under control**
- **Prompt:** `{{cmd}} Create three Claim cases through the DX API as test data for our regression run.`
- **Needs:** Claude Code with the plugin; a non-production environment.
- **Expected result:** it names in one line the emails, integrations and SLAs the case type can trigger, creates the cases, tags them with the run ID and checks them with the case details. For a reusable suite, it suggests handing the request and response contract to Playwright `APIRequestContext` or your API tool.

**10. Review a change set before merge**
- **Prompt:** `{{cmd}} Review the rules changed in branch QA_ELIG before we merge.`
- **Needs:** Claude Code with the plugin (read only).
- **Expected result:** each branch rule reviewed with Pega's rule review guidance, with warnings and guideline findings, and a check that tests exist and ran for the changed behaviour. Approving and merging stay with you in Pega unless you ask it to and your access allows it.

## 8. Coming from the earlier names
{{#if combined,single}}
- Names: skill `pega` is now `casework`; the plugin `pega-companion` is now `casework`; the command is `/casework:casework` (plugin) or `/casework` (skill copy). The behaviour of the skill did not change in the rename.
{{/if}}
{{#if skill}}
- Names: skill `pega` is now `casework`; the plugin `pega-companion` is now `casework`; the command is `/casework:casework` (plugin) or `/casework` (skill copy). The behaviour of the skill did not change in the rename.
- **claude.ai:** a skill uploaded under the old name is not replaced by the new one. In **Plugins > Your plugins**, open the `pega` skill, open its menu and choose **Delete**, then upload `{{skill_zip}}` as in section 2.
- **Claude Code local copy:** delete the old `pega/` folder from `~/.claude/skills/` (or the project's `.claude/skills/`), then install the plugin or the new zip.
{{/if}}
- **Claude Code plugin `pega-companion@qa-pega`:** it and `casework@devran` answer the same requests, so with both installed Claude sees the same skill twice. The `devran-install` installer only warns; it never removes the old plugin. To remove it, run the old package's installer in its `pega-companion-install` folder: Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. Without that package: `claude plugin uninstall pega-companion@qa-pega`, then `claude plugin marketplace remove qa-pega`.

## 9. Support
LTS line 4.1.x, supported for 12 months from 2026-11-17; plugin {{version}}. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## 10. Licence
{{#if combined,single}}
Apache License 2.0 (`LICENSE.txt` in the plugin folder). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the plugin's `skills/casework/` folder has the details.
{{/if}}
{{#if skill}}
Apache License 2.0 (`LICENSE.txt` in the zip). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the zip has the details.
{{/if}}
