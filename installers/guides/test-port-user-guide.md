# test-port: User Guide ({{version}} LTS)

{{#if combined}}
A Claude Code plugin that migrates Tosca Commander tests to a Playwright Test (TypeScript) framework, test by test, and proves each migrated test against Tosca. It is the Devran plugin `test-port` (earlier name: `tosca-to-playwright`); the combined guide `devran-user-guide.md` is next to this file. For Pega applications it builds on a proven Pega layer. Claude does the work. You give access (the open workspace, the target folder, the test environment) and make the decisions.
{{/if}}
{{#if single}}
A Claude Code plugin that migrates Tosca Commander tests to a Playwright Test (TypeScript) framework, test by test, and proves each migrated test against Tosca. It is the Devran plugin `test-port` (earlier name: `tosca-to-playwright`); the combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder. For Pega applications it builds on a proven Pega layer. Claude does the work. You give access (the open workspace, the target folder, the test environment) and make the decisions.
{{/if}}

## 1. Before you start
- [ ] Claude Code (Desktop **Code** tab, terminal or IDE).
- [ ] Node.js 22 or later: `node --version`.
- [ ] The installer needs the `claude` command (`claude --version`; in PowerShell on Windows), also when you use the desktop app. If it is missing, install Claude Code: https://code.claude.com/docs/en/setup
- [ ] For the extraction: Tosca Commander 2026.1 (Patch 2 recommended) with the MCP add-in on, the workspace open, and `MCP_LOCAL_AUTH_TOKEN` set for your account (Tosca's MCP setup).
- [ ] Optional, for Pega applications: Pega's Infinity Authoring plugin, signed in to the Pega environment the tests run against. Claude reads the application, case types, personas and decision rules read-only.
- [ ] A target folder: a new one, or your existing Playwright project.

## 2. Install
{{#if combined}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). There is no claude.ai upload for this plugin. Use the `devran-install` package that this guide came with; one installer handles all seven Devran plugins.
{{/if}}
{{#if single}}
Claude Code only (terminal, IDE or the Code tab of Claude Desktop). There is no claude.ai upload for this plugin. Use the `test-port-install` package that this guide came with; it installs this plugin only. The combined package `devran-install` installs all seven Devran plugins.
{{/if}}
- [ ] Close Claude (the app and any Claude Code session) before you run the installer; open it again afterwards. On Windows the installer stops while Claude runs; on a Mac it only warns.
{{#if combined}}
- [ ] Windows: double-click `install-windows.cmd`. It installs all seven plugins.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs all seven plugins.
- [ ] To install only this plugin: Mac `bash install.sh test-port`; Windows (PowerShell, in the folder) `powershell -ExecutionPolicy Bypass -File install.ps1 test-port`.
{{/if}}
{{#if single}}
- [ ] Windows: double-click `install-windows.cmd`. It installs this plugin only.
- [ ] Mac: double-click `install-mac.command` (if macOS blocks it: System Settings > Privacy & Security > Open Anyway), or run `bash install.sh` in that folder. It installs this plugin only.
- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt). Installing several packages one after the other adds them to the same `devran` catalogue.
{{/if}}
- [ ] Restart Claude.
- [ ] Check: typing `{{cmd}}` offers the skill, and `claude plugin list` shows `test-port@devran` with version {{version}} and the Status line enabled.

The installer checks the SHA-256 of every package before it does anything else (it stops when `SHA256SUMS.txt` is missing or does not match), builds one local marketplace named `devran` in `$HOME/claude-plugins/devran` (Windows: `$HOME\claude-plugins\devran`) and installs the plugins from it. The previous folder stays until the new one is installed and comes back if the install fails; the last two earlier versions are kept. Running it again is safe and updates the plugins; naming plugins adds or updates only those. It warns when Node.js 22 is missing, and about the earlier `tosca-to-playwright` plugin (section 14), which it never removes.

**Update:** run the installer of the new package. **Remove:** Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall` (this removes all Devran plugins together; files are kept as `devran.removed-*` folders).

The plugin folder is `$HOME/claude-plugins/devran/plugins/test-port/` (Windows: `$HOME\claude-plugins\devran\plugins\test-port\`). In this guide, "in the plugin folder" means that folder.

## 3. The journey
Start with the skill name and say what you want, for example:
- `{{cmd}} Migrate ExecutionList "Regression" to a new Playwright project in <folder>.`

Claude shows this table at the start and after every step, with done / **now** / next / later:

| # | Step | What happens |
|---|---|---|
| 1 | Check environment | `t2p doctor` finds where Tosca runs and how to reach it (R1 same machine, R2 snapshot from the Tosca machine, R3 remote MCP). Nothing is asked that it can detect. |
| 2 | Read Tosca | A read-only, resumable extraction of the scope. Values of type Password or Secret are replaced before anything is written, and a password typed as plain text into a password field is not copied into the code; keep real credentials out of plain step values. With the Pega plugin, Pega facts are read too. |
| 3 | Inventory | Counts, platform, failure settings, missing TCPs, what the generator can convert, and a time estimate. |
| 4 | Analyse | The design per Tosca signal, the personas, a decision per TestCase (Move, Keep, Retire, Exclude), level debt (business rules tested through the UI), and two architecture prototypes made from your own tests. |
| 5 | Plan | At most two rounds of four questions, each with a recommendation and alternatives. The answers go to `migration/plan.json`. |
| 6 | Generate | The framework and the tests. You fill the environment file (origin, paths, the operator label per persona); secrets go to `.env`, a shared lab file or the CI secret store. |
| 7 | Prove | Types, lint (with the project's ESLint config), discovery, every Tosca check counted, a mutation per check, stability, runs. |
| 8 | Compare with Tosca | The latest Tosca run per TestCase next to the Playwright verdict, with the build evidence. |
| 9 | Report | Closed and open per TestCase, open items grouped by cause, each with its next step. |
| 10 | Cut over | Your team and its accountable owner approve. |

You are asked only for a real decision, a sign-in or access Claude cannot get. Claude runs every proof it can itself. When something blocks, you get one plain question per cause (what the test needs, where the value goes, who has it) or a numbered checklist with one action per step, and Claude continues after your "done". Passwords and user names of real accounts are always yours to enter.

## 4. Choose the architecture
Claude recommends one and shows both as prototypes made from your own TestCases (`migration/blueprints/A.md` and `B.md`):
- **A. Layered Playwright** (default): screens, flows, data modules and one spec per business area, on the Pega layer for Pega applications. For a test or development team.
- **B. BDD on A**: Gherkin features run by playwright-bdd on the same framework. Declarative scenarios (sign in, one business action with a data table, one Then per Tosca check), Scenario Outlines for data rows, Tosca names as test titles, dates and common patterns in plain words. For business readers. It adds a layer to maintain.

## 5. What you get
- The framework:
  - for Pega, `src/pega/` (fields by test id, case view, tables, waits, sign-in with an identity check, the environment gate and the rendering contract);
  - `src/screens/`, `src/flows/`, `src/data/`;
  - the tests under `tests/` (A), or `features/` and `steps/` (B);
  - one Playwright project per Tosca ExecutionList configuration.
- `src/fixtures/test.ts`: `signIn(persona)` and `as(persona)` for persona switches.
- `config/environments/<env>.json` (chosen with `TEST_ENV`) and `.env.example` with every variable name the tests need.
- CI, when chosen: a GitHub Actions or Azure DevOps pipeline and `docs/ci.md`. Stages: checks (including the secret scan's own self-test), tests (pull request: the changed tests 3 times in A, all scenarios once in B; nightly and manual: everything, sharded with one account slice per shard), and merged reports scanned for secrets.
- `docs/runbooks.md` (Pega projects; in an existing project `<src>/docs/runbooks.md`): run, add a test, field, persona or case type, Pega and Playwright upgrades, triage, secrets.
- `migration/`:
  - `ledger.json`: every Tosca TestCase or row, its test, its check counts and every proof;
  - `report.md`: proof levels L1 builds, L2 every check present, L3 every check mutated once and killed at that check, L4 stable, L5 same verdict as Tosca on the same build, L6 same failed step (n/a where Tosca passed). Also closed and open counts and open items by cause;
  - `equivalence.md` (the Tosca comparison), `build-evidence.md` (that the build did not change between the runs), `changes.md` (every departure from the Tosca structure).

"Passed" is never presented as "equivalent to Tosca". Equivalence needs the same build and data on both sides.

## 6. Fill the environment and run it yourself
**The environment file** `config/environments/<env>.json` (the file name is the environment; `TEST_ENV` selects it):
- [ ] `origin`: scheme and host of the Pega environment, for example `https://pega-test.example.com`.
- [ ] `paths`: `login`, `portal` (the application's portal URL path) and `ping`.
- [ ] `personas`: per Tosca persona a list of accounts, each with `userVariable`, `passwordVariable` (the names of the variables, never values) and `label` (the operator name the portal shows).
- [ ] `session`: `login-per-test` (default) or `storage-state`.

Generation fills what the Tosca configuration already holds (never a password): the origin (for example from `PEGA_Origin`), the login and ping paths, and each persona's operator label (for example `PEGA_UserLabel_<persona>`); the generate output names the TCP of each value and what is left to fill. `userVariable` and `passwordVariable` may name variables that a shared lab file already has (for example `PEGA_USER_LABADMIN`).

**The values** go to `.env` (copy `.env.example`), to a shared lab file named by `DOTENV_PATH`, or to the CI secret store.

**One session per operator:** Pega signs an operator out when the same account signs in elsewhere. Do not run the tests while someone uses a test account in a browser, and never start two runs (or a Tosca and a Playwright run) on the same accounts at the same time.

**Run it yourself** (macOS or Linux shell; in PowerShell set `$env:TEST_ENV='<env>'` first):
- [ ] The first time `npm install` (commit `package-lock.json`); afterwards `npm ci`. Then `npx playwright install chromium`.
- [ ] `TEST_ENV=<env> npm run check`: types, lint, framework self-tests.
- [ ] `TEST_ENV=<env> npm run contract`, then `TEST_ENV=<env> npm test`.
- [ ] `npm run scan-secrets` after every run that produced artifacts.

In an existing project the scripts are `tosca:check`, `tosca:test`, `tosca:contract` and `tosca:scan-secrets`.

**Before the first pipeline run:**
- [ ] `npm install` once, and commit `package-lock.json` (the pipeline uses `npm ci`).
- [ ] A self-hosted runner or agent pool with Docker and network access to the test environment. GitHub Actions: set the repository variable `T2P_RUNNER` to its label (default `self-hosted`). Azure DevOps: set `pool.name` and the variable group.
- [ ] The secrets that `docs/ci.md` lists, in the CI secret store.

## 7. Read the report
`migration/report.md` gives each TestCase a status:
- **migrated:** L1–L5 reached, and L6 where Tosca failed (proof counts only on the code it ran against: a change to that code reopens L3–L5);
- **accepted:** you accepted an open test with a reason (`t2p accept`); the report lists the reason, and a code change voids it;
- **covered:** the Pega layer makes its checks (the gate, the sign-in);
- **exclude / keep / retire:** your decisions;
- **open (...):** what is still missing, for example `open (L3 not run)` or `open (blocked: …)`. The "Open items by cause" table says in plain words what a blocked test needs and who has it.

"To review" lists notes for the test owner, for example a TestCase whose name promises an error ("invalid password") while its Tosca steps check that the sign-in succeeds. Such a test keeps its own password variable (it types a wrong password on purpose), so the test owner gives that value. These notes do not block closing.

**Different from Tosca.** A different verdict has one of three causes:
- a product or data difference between the two runs (another build, other data): report it, and record the build evidence;
- a conversion difference: Claude fixes the migrated test from the Tosca source and the trace;
- a Tosca test that contradicts itself (for example its name says "invalid password" and its steps expect an accepted sign-in): the test owner decides, either to fix the Tosca test or to give the value the step types. Until then the test stays open, or the owner accepts it with a reason (`t2p accept`).

L3 shows `full` when every check was mutated and killed, `sampled (n of m checks)` for a risk sample (not proof, the test stays open; `full` is the default and the right choice, also when Pega facts are not available, because level debt then cannot be found), and `inconclusive` when a mutant failed in another step. L5 closes only with build evidence for that Tosca run: record with Claude that both runs used the same build (`t2p compare --build-evidence`). `t2p report --strict` exits 1 while anything is open or different. "Open items by cause" gives one next step per cause.

## 8. Into an existing Playwright project
- [ ] Claude analyses the project first (`t2p detect-target`, nothing is run) and shows its runner, structure, conflicts and advice.
- [ ] The migration follows your project. The code goes to `src/tosca/` (or `tosca/` without a `src/` folder) and `<your testDir>/tosca/`, with the environment files in `<that folder>/config/`. The generated fixture extends your own `test`, and the Tosca projects carry a `tosca-` prefix.
- [ ] Your own files change only through patches in `migration/patches/`: the config, `package.json` scripts (`tosca:check`, `tosca:test`, `tosca:contract`, `tosca:scan-secrets`) and `.gitignore`. They are applied only on your yes, and never over a file that changed since.
- [ ] Your own tests keep running as before, also without the migration's environment.
- [ ] From @playwright/test 1.44 the migrated code compiles and lists (proven); runs below 1.65 are to verify. Below 1.44, Claude proposes the upgrade first.
- [ ] A project made with 0.2.1 is upgraded in place to the layered layout. Files you never changed move to `migration/retired-0.2.1/`; files you changed are listed so you can carry the changes over.

## 9. Re-run and update
Run the same request again after Tosca changes:
- only the tests whose source changed are regenerated;
- tests are never duplicated;
- a file you edited is kept, and the new version is written next to it as `.t2p-new`.

## 10. Limits
- **Generated as a failing test with its reason** (so nothing passes silently; Claude converts them case by case): Tosca tables (Constraint/Select), `{CALC}`, API payloads and headers, TDS references, and unknown expressions.
- **Listed as notes or Keep, not generated:** Recovery and CleanUp scenarios (they become notes and fixtures), closed shadow roots (escalated), and non-web engines (classified and reported).
- **Proven combinations:** see the support matrix (`skills/migrate/references/support-matrix.md` in the plugin folder). Everything else is "to verify" until it runs at your site. Azure DevOps pipelines validate against Microsoft's published schema; run the first pipeline on your own agent pool before cut-over.
- **Secrets:** they come from environment variables (`T2P_SECRET_<NAME>` for Password TCPs, `T2P_SECRET_STEP_<NAME>` for Password step values, `PEGA_USER_*` and `PEGA_PASSWORD_*` for persona accounts). They are never written to code or a report, and every pipeline scans its artifacts. In the snapshot, values of type Password or Secret are replaced; a password typed as plain text into a password field is not copied into the code (the report asks to rotate it).
- **Parallel runs** need one account per persona per worker and per CI shard; every account must be its own operator (two entries with the same user name stop the run before any sign-in). The suite starts with 1 worker.
- **A hidden Tosca password in a sign-in step** (one user name, one password) is not in the snapshot: the migration assumes the password of the persona account with that user name, and the report and `changes.md` say so. A test whose name says it types a wrong password (tagged `@t2p-negative`) and a change-password step keep their own variable.
- **Tosca's "Continue" failure setting** is generated with hard asserts (no soft checks), so L6 is not comparable for those checks.
- **Blueprint A** keeps each Tosca step as a step of the test (a faithful transcript: the same sequence repeats in tests of one area, and Tosca expressions are evaluated at run time). Blueprint B already gives shared business flows and plain-word values.
- **What the plugin reads, writes and sends:** `skills/migrate/references/data-boundary.md` in the plugin folder.

## 11. Troubleshooting
See `skills/migrate/references/troubleshooting.md` in the plugin folder. The most common causes:
- Commander is closed.
- The MCP add-in is off.
- The add-in uses another port: doctor finds it; or set `T2P_MCP_URL=http://localhost:<port>/mcp` before starting Claude.
- The token is missing.
- A running ExecutionList blocks the MCP server until it ends.
- A test reported as **blocked** misses a variable or an account, not code: set what the report names, then run it again.

## 12. Use cases

Each use case shows a prompt you can copy, what you need, and what a good answer looks like. Values in angle brackets are placeholders.

The plugin's CLI does the deterministic work; Claude does the parts that need judgement and runs the commands itself. It shows the journey (done / now / next / later) after every step and asks you only for a decision, a sign-in or access it cannot get. Every migrated test is reported by proof level: L1 builds, L2 every Tosca check present, L3 every check proven live by mutation, L4 stable, L5 same verdict as Tosca, L6 same failed step.

**1. Migrate an ExecutionList to a new framework**
- **Prompt:** `{{cmd}} Migrate ExecutionList '<list name>' to a new Playwright project in <folder>.`
- **Needs:** Claude Code on the Tosca machine with the MCP connection (or a snapshot folder from it); Node.js 22.
- **Expected result:** the environment check, a read-only extraction, the inventory and the analysis with two architecture prototypes made from your own tests. Then at most two rounds of plan questions with a recommendation each, and a generated framework that type-checks, lints and lists every test (after installing its packages from the npm registry or your company mirror). The report counts closed and open TestCases. Nothing in Tosca changes.

**2. Build it on the Pega layer, with Pega facts**
- **Prompt:** `{{cmd}} Migrate the Pega tests of ExecutionList '<list name>'; read the Pega application too.`
- **Needs:** as in 1, and Pega's Infinity Authoring plugin signed in to the environment the tests run against.
- **Expected result:** the application, case types, personas and decision rules read-only, after a target check. Pega fields are addressed by test id, sign-in checks the operator, and an environment gate and a rendering contract run before the tests. Business rules tested through the UI are listed as level debt and get every check mutated under the risk budget.

**3. Choose BDD for business readers**
- **Prompt:** `{{cmd}} Migrate '<folder>' as Gherkin scenarios that our analysts can read.`
- **Needs:** as in 1.
- **Expected result:** Blueprint B with declarative scenarios (sign in, one business action with a data table, one Then per Tosca check), Scenario Outlines for data rows and Tosca names as test titles. Dates and common patterns read in plain words. The same proof levels as A.

**4. Migrate into an existing Playwright project**
- **Prompt:** `{{cmd}} Migrate the folder '<folder path>' into my project <repo folder>.`
- **Needs:** as in 1, and your project.
- **Expected result:** a profile of your project first (`migration/target-profile.md`: runner, structure, conflicts and advice; nothing is run). The code then goes to its own folders and extends your fixture. Changes to your config, `package.json` and `.gitignore` come as diffs and are applied only on your yes. Your own tests keep running as before.

**5. Extract on the Tosca machine, generate on another**
- **Prompt:** `{{cmd}} Extract ExecutionList '<list name>' into a snapshot folder <folder>; I will generate on my laptop.`
- **Needs:** on the Tosca machine: Commander open with the workspace, the MCP add-in on, `MCP_LOCAL_AUTH_TOKEN` set, and Claude Code, or Node.js with a copy of the plugin's `scripts/` folder (t2p.mjs and lib/). Node.js on the other machine.
- **Expected result:** a consistent, resumable snapshot in which values of type Password or Secret are replaced. A password typed as plain text into a password field is not copied into the generated code either; the report asks to rotate it (keep real credentials out of plain step values). If the extraction stops, the same command resumes it. On the other machine the same skill continues from that folder.

**6. Prove the tests against the application**
- **Prompt:** `{{cmd}} Run the migrated tests in <folder> against <test environment> and prove the assertions work.`
- **Needs:** a reachable test environment; the variables of `.env.example`.
- **Expected result:** the missing variables named before anything runs. Then a run per Tosca configuration, stability repetitions, and a mutation of every check (with a time estimate up front). A mutant counts only when the test fails at that check; a failure in another step is reported as inconclusive. A test that misses a variable or an account is reported as blocked, not as failed. `t2p verify` exits 1 when something failed (a failed repetition included) and 3 when tests are only blocked. A stopped run continues with `--resume`.

**7. Fix failing or open items**
- **Prompt:** `{{cmd}} Close the open items in <folder>.`
- **Needs:** a reachable test environment.
- **Expected result:** the open items grouped by cause, each with a fix from the trace and the Tosca source, or one question with a recommendation. No assertion is removed or loosened, no test is skipped and no retries are added. A real product defect stays a failing test and is reported.

**8. Compare with Tosca and record the build evidence**
- **Prompt:** `{{cmd}} I ran ExecutionList '<list name>' in Tosca; compare its results with the Playwright run.`
- **Needs:** Claude Code on the Tosca machine with the MCP connection to read the results (on route R2, copy the results file it writes to the target); a Playwright run.
- **Expected result:** `migration/equivalence.md` with the latest Tosca run per TestCase next to the Playwright verdict. Only verdict fields and failed step names are read, never step values. It checks and records that both runs used the same build (for Pega: the rule versions and their timestamps) in `migration/build-evidence.md`, which the report keeps: without that evidence the same verdict does not close L5.

**9. Set up CI**
- **Prompt:** `{{cmd}} Add an Azure DevOps pipeline for <folder> on our self-hosted agents.`
- **Needs:** the generated project with `package-lock.json` committed; your CI provider (Azure DevOps or GitHub Actions); a self-hosted runner or agent pool with Docker and network access to the test environment (GitHub: the `T2P_RUNNER` label); the secrets in the CI secret store.
- **Expected result:** a pipeline with checks (the secret scan proves itself first), tests (pull request: the changed tests 3 times in A, all scenarios once in B; nightly and manual: everything, sharded with an account slice per shard) and merged reports scanned for secrets. GitHub Actions is proven on a fixture; Azure DevOps is to be proven on your agents. Also `docs/ci.md` with the variables to set and the projects a run can select. In an existing project it is an example to merge.

**10. Report the migration status**
- **Prompt:** `{{cmd}} Give me the migration status of <folder> for the team.`
- **Needs:** the target project with its `migration/` folder.
- **Expected result:** `migration/report.md`: the proof table per TestCase, closed and open counts, blocked tests with what to set, and open items by cause with their next step. Also the build evidence, the owner's acceptances with their reasons, and review notes with what to do and whether they block. "Passed" is never presented as equivalent to Tosca. `t2p report --strict` exits 1 while anything is open or different, for a CI cut-over gate.

**11. Continue from a snapshot or model someone gave you**
- **Prompt:** `{{cmd}} Migrate from the snapshot (or migration/model.json) in <folder> to a new project in <folder>.`
- **Needs:** the snapshot folder or `model.json` a colleague extracted on the Tosca machine; Node.js 22. No Tosca connection on this machine.
- **Expected result:** the same journey from the inventory onwards (analysis, plan questions, generation, proof); Tosca results for the comparison come as a file from the Tosca machine (`t2p results --out <file>`).

## 13. Support
LTS line 1.0.x, supported for 12 months from 2026-11-17; current plugin {{version}}. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.

## 14. Coming from `tosca-to-playwright`
- Names: the plugin `tosca-to-playwright` (marketplace `qa-migration`) is now `test-port`; the command is `{{cmd}}` (was `/tosca-to-playwright:migrate`). The skill name `migrate` and the `t2p` command line are unchanged.
- **Claude Code plugin `tosca-to-playwright@qa-migration`:** it and `test-port@devran` answer the same requests, so with both installed Claude sees the same skill twice. The `devran-install` installer only warns; it never removes the old plugin. To remove it, run the old package's installer in its `tosca-to-playwright-install` folder: Mac `bash install.sh --uninstall`; Windows `powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall`. Without that package: `claude plugin uninstall tosca-to-playwright@qa-migration`, then `claude plugin marketplace remove qa-migration`.
- **Upgrade note for projects generated earlier.** `test-port` writes its own name into the `Generated by` / `Created by` header comment of every generated file (and the `.gitignore` marker comment), where `tosca-to-playwright` wrote its old name. Regenerating a project that an earlier version proved (1.0.0 or 1.0.1) rewrites that header in every generated file. The proof hash of the code changes, so levels L3 to L5 reopen and must be proven again (mutation and stability runs), and files you edited receive `.t2p-new` copies: the newly generated version, which differs from the earlier generated version only in that header (your edited file is left as it is). The generated test behaviour is unchanged, so the earlier lab evidence still describes what the tests do, but it does not count as proof for a regenerated project until it is re-proven. Projects that you do not regenerate are not affected.

## 15. Licence
Apache License 2.0 (`LICENSE.txt` in the plugin folder). Independent project: not affiliated with, endorsed by or sponsored by Tricentis GmbH, Pegasystems Inc., Microsoft Corporation or Anthropic, PBC; see `NOTICE.txt` in the plugin folder. You may use, change and share it. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, and keep the copyright and attribution notices.
