# aidd-orchestrator: User Guide ({{skill_version}} LTS, plugin {{version}})

Turns one Claude Code session into the orchestrator for one project folder. It clarifies each task, writes testable acceptance criteria, scores how hard and how risky the task is, and takes the cheapest route that can do the work: the session itself, one specialist subagent, parallel subagents, or a side session only when needed. It picks the model and effort for each worker before handing work over, re-runs the tests itself on the exact commit under review, and has every delegated or non-trivial change reviewed by a fresh reviewer on a different model. It never merges, pushes, opens a pull request or deletes anything without your yes. State lives in a task ledger in the project, so any new session can pick up where the last one stopped.

{{#if combined}}
This is the Claude Code plugin `aidd-orchestrator` of the Devran set, installed with the `devran-install` package. The combined guide `devran-user-guide.md` is next to this file.
{{/if}}
{{#if single}}
This is the Claude Code plugin `aidd-orchestrator` of the Devran set, installed with its own package, `aidd-orchestrator-install`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.
{{/if}}

## 1. Before you start
- [ ] Claude Code (terminal, IDE, or the Code tab of Claude Desktop). It does not work in claude.ai chat and cannot be uploaded there. It is distributed as a plugin only.
- [ ] A git repository is strongly recommended. Without git, writer workers run one at a time and there is no branch isolation.
- [ ] An automated test suite makes the verification gate strong. Without one, tasks are reported as `partial — no automated tests` unless you add tests.
- [ ] Claude Code 2.1.292 or later, so the orchestrator can set the model and effort of each subagent call. Older versions use the defaults in the agent files.
- [ ] A plan with enough usage for multi-agent work: a delegated task uses about two subagents (worker and reviewer), a task in parallel parts up to three writers at a time.

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `devran-install` package that this guide came with. One installer handles all seven Devran plugins.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). Use the `aidd-orchestrator-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
{{/if}}
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
{{#if combined}}
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh aidd-orchestrator`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 aidd-orchestrator`.
{{/if}}
{{#if single}}
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
- [ ] Restart Claude.
- [ ] Check: `claude plugin list` shows `aidd-orchestrator@devran` with version {{version}} and the Status line enabled; typing `{{cmd}}` offers the skill.

The installer checks the SHA-256 of every package before it does anything else, builds one local marketplace named `devran` in `$HOME/claude-plugins/devran` (Windows: `$HOME\claude-plugins\devran`) and installs the plugins from it. The previous folder stays until the new one is installed and comes back if the install fails; the last two earlier versions are kept. Running it again is safe and updates the plugins; naming plugins adds or updates only those.

**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. This removes the `devran` marketplace and all Devran plugins together. What the skill created in a project (`docs/tasks/`, `.claude/agents/`) stays until you delete it.

**The agents.** The plugin ships the nine subagents (`architect`, `debugger`, `docs-writer`, `explorer`, `implementer`, `integrator`, `reviewer`, `security-reviewer`, `test-engineer`) as `aidd-orchestrator:<name>`, for example `aidd-orchestrator:reviewer`. The skill's setup copies the same files into the project's `.claude/agents/` (only after you approve, never over an existing file), where they have plain names such as `reviewer`. For orchestrated work in a project use those project copies; to use one agent on its own without changing a project, use the plugin's scoped agents.

## 3. First use
1. In the project folder, run `{{cmd}} setup`. It reports what exists (git, test suite, `CLAUDE.md`, ledger, agents) and proposes what is missing:
   - `docs/tasks/LEDGER.md` (task ledger) and task specs for larger tasks;
   - nine specialist agents in `.claude/agents/` (explorer, architect, implementer, test-engineer, debugger, reviewer, security-reviewer, docs-writer, integrator);
   - with a git remote: `worktree.baseRef: "head"` in `.claude/settings.json`, so new worktrees include your local merges;
   - `.claude/worktrees/` in `.gitignore`.
   It never runs `git init`, overwrites `CLAUDE.md` or replaces existing agent files without asking.
2. If `.claude/agents/` was new, restart the session when the skill asks: new agents load only after a restart.
3. Give tasks with `{{cmd}} <task>`.

The skill runs only when you invoke it; Claude does not load it on its own.

**How it routes work**

It scores each task on four points (how clear the spec is, how many files it touches, how new the work is, how risky it is) and takes the first route that fits:

| Route | When | Who does it | Verification |
|---|---|---|---|
| R3 side session | You ask for one, or a part must run unattended for a long time and end in its own branch | A separate session in its own worktree (at most one per task) | Tests and review per part, merge, integration run |
| R2 parallel subagents | Two or more independent parts, each of real size | One subagent per part in its own worktree, at most three at once | Tests and review per part, merge, integration run |
| R1 one subagent | A feature or fix of medium difficulty, or work that needs many files read | One subagent in its own worktree | Tests, then a fresh reviewer |
| R0 this session | Small, clear work | The session itself | It runs the checks; a reviewer only when the change is risky |

Each worker gets a model and effort that fit the work: Haiku for lookups and mechanical edits, Sonnet for implementation, Opus for design and for reviewing work written on Sonnet. Risky changes (authentication, secrets, permissions, data, migrations) always get an independent review that also checks the security side, whatever the route. When a worker fails, the orchestrator raises the effort or the model one step; after two failed rounds it changes the approach and asks you only when a decision, access or permission is yours.

## 4. Connections
None. It uses Claude Code's own subagents, git worktrees and shell. Parallel sessions use the host's session tool where one exists (for example the Code tab of Claude Desktop), `claude --worktree`, or subagents in worktrees.

## 5. Limits
- Claude Code only. It has no skill ZIP: claude.ai rejects its Claude Code settings, so it cannot be uploaded there.
- Multi-agent work uses several times the tokens of a single session; small tasks get no workers. Check `/usage` after the first few tasks.
- The reviewer runs on another model than the author; on providers where fewer models are available, set the model aliases in `.claude/agents/` to what you have.
- `CLAUDE_CODE_EFFORT_LEVEL` or `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, when set, override the model and effort the orchestrator picks.
- Results depend on your test suite: without tests, "verified" becomes "partial" with substitute evidence.
- Tested end to end on sample projects (setup, M and L tasks, parallel worktree sessions, merge conflicts); results on your codebase depend on its test suite.

## 6. Troubleshooting
- **"Agent not found" after setup:** restart the session; agents in a new `.claude/agents/` folder load only after a restart.
- **A worker does not see your latest local merge:** accept `worktree.baseRef: "head"` in setup (or add it to `.claude/settings.json`), and start workers while the main checkout is on the default branch; otherwise push first.
- **Tests fail in a worker but pass for you:** the worktree lacks installed dependencies or gitignored files. Put the install step in `CLAUDE.md` and list files such as `.env` in `.worktreeinclude`.
- **Costs are high:** check `/usage` by subagent type; lower the model or effort of a role in `references/routing.md` of the skill or in its `.claude/agents/` file; avoid asking for side sessions for parts a subagent can do.
- **The session got long:** start a new session and run `{{cmd}}`; it resumes from the ledger.

## 7. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

**1. Bootstrap a project**
- **Prompt:** `{{cmd}} setup`
- **Needs:** Claude Code in the project folder.
- **Expected result:** one list of what exists and what is missing, then, after your yes, the ledger, the nine agents, the worktree settings and a `.gitignore` entry. Nothing existing is overwritten. If the agents folder is new, it asks you to restart.

**2. A small fix done in the session**
- **Prompt:** `{{cmd}} Fix the typo in the error message of the login form.`
- **Needs:** a set-up project.
- **Expected result:** small and clear, so the session makes the edit itself, runs the relevant checks and reports with the fixed format (verified, partial or blocked). No subagents and no LLM review.

**3. A feature with acceptance criteria**
- **Prompt:** `{{cmd}} Add rate limiting to the /api/orders endpoint: 100 requests per minute per API key.`
- **Needs:** a set-up project with tests.
- **Expected result:** it restates the goal, challenges weak assumptions, and writes testable criteria ("the 101st request within a minute returns 429"). Scored as medium difficulty, routed to one subagent: an implementer on Sonnet works in its own worktree; the orchestrator re-runs the tests itself on that commit, then a fresh reviewer on another model checks the real diff against the criteria. The report shows the score, the route and the model and effort of each worker. You get the report and are asked before the merge.

**4. Challenge the first idea**
- **Prompt:** `{{cmd}} Cache every database query in memory to speed up the reports page.`
- **Needs:** a set-up project.
- **Expected result:** before any code, it names the risks (stale data, memory growth), asks at most three focused questions and proposes a better-established option with the reason. Work starts only after the criteria are clear.

**5. A large change split into parallel parts**
- **Prompt:** `{{cmd}} Add CSV export to the orders, customers and invoices pages.`
- **Needs:** git; a set-up project.
- **Expected result:** three independent parts: one subagent per page with its own file set, each in its own worktree, at most three at once; no side sessions unless you ask for them. Each part is tested and reviewed; after your yes the parts are merged in order and the integrator runs the full suite.

**6. A failure with an unknown cause**
- **Prompt:** `{{cmd}} The nightly build fails in test_invoice_totals since yesterday; find out why and fix it.`
- **Needs:** a set-up project.
- **Expected result:** a debugger subagent reproduces, isolates and explains the root cause, applies the minimal fix and proves it with the failing test now passing. The report keeps observation, cause and fix apart.

**7. A security-sensitive change**
- **Prompt:** `{{cmd}} Let users reset their password by email.`
- **Needs:** a set-up project.
- **Expected result:** scored as high risk, so the independent reviewer runs at high effort and also checks token handling, expiry and input validation; a separate security specialist is added only when the change needs one (for example cryptography). Blocking findings go back to the implementer as one fix list; after two failed rounds the orchestrator changes the approach and asks you only for a decision that is yours.

**8. Add missing tests first**
- **Prompt:** `{{cmd}} The pricing module has no tests; add tests that pin down the current behaviour before we refactor it.`
- **Needs:** a set-up project.
- **Expected result:** a test-engineer writes tests only, in its own worktree, and reports bugs it finds instead of fixing production code. The tests are merged before any refactoring starts.

**9. Resume in a new session**
- **Prompt:** `{{cmd}} What is open?`
- **Needs:** a project with a ledger.
- **Expected result:** it reads `docs/tasks/LEDGER.md` and lists open, planned and blocked tasks with their next step, without needing the earlier conversation.

**10. Merge after review**
- **Prompt:** `{{cmd}} Merge T-004.`
- **Needs:** a task reported as verified.
- **Expected result:** it merges the approved branch into the default branch, resolves trivial conflicts itself and re-runs the tests, updates the ledger, and asks once whether to clean up the finished worktrees. It never pushes or opens a pull request without your yes.

## 8. Coming from the earlier names
- Names: the skill keeps the name `aidd-orchestrator`; it is now also a plugin, and the plugin is the only route (the earlier skill ZIP is no longer distributed). The command is `{{cmd}}`. The behaviour of the skill did not change.
- **Earlier skill copy:** if you extracted the earlier skill ZIP into `~/.claude/skills/aidd-orchestrator/` or a project's `.claude/skills/`, delete that folder before you install the plugin. Files that the skill's setup created in a project (`docs/tasks/`, `.claude/agents/`) stay and keep working.

## 9. Support
LTS line 1.3.x, supported for 12 months from 2026-11-19; plugin {{version}}. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## 10. Licence
Apache License 2.0 (`LICENSE.txt` in the plugin folder). You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, keep the copyright and attribution notices, and keep the attributions of `NOTICE.txt` readable. `INSTALL.md` in the plugin's `skills/aidd-orchestrator/` folder has the details.
