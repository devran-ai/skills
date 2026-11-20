# Changelog

## 1.0.2 LTS (2026-11-20)

Renamed from tosca-to-playwright (trademark-free name; no functional change). The migration logic is unchanged, so the 1.0.0 test and lab evidence applies.
- The plugin is now `test-port` and the command is `/test-port:migrate` (was `/tosca-to-playwright:migrate`). The skill name `migrate` is unchanged.
- The plugin name in generated file headers, the CLI banner, the data-boundary page, the MCP client name and the `.gitignore` marker comment is now `test-port`; no generated code behaves differently.
- Includes the earlier comment-only change in `scripts/lib/bdd.mjs` (the lab-specific property example is now `"APP_DateOfBirth"`).
- Added `NOTICE.txt` (non-affiliation and trademark attribution) and repository and homepage metadata; the owner and author string is "Devran".

## 1.0.1 LTS (2026-11-18)

Packaging and documentation patch release. The migration logic is unchanged, so the 1.0.0 test and lab evidence applies.
- The package now ships the Apache 2.0 licence text (`LICENSE.txt`), which `plugin.json` already declared; README and user guide have Licence and Support sections.
- Generated Azure DevOps and GitHub Actions files: the header comment no longer names a fixed plugin version, and the Azure DevOps header asks to run the first pipeline on your own agent pool before cut-over.
- Documentation: dated support window, issue route, and version names as Tricentis and Pega write them.

## 1.0.0 LTS (2026-11-17)

The first long-term-support release: 0.3.0 plus the fixes found in release testing. From 1.0.0 on, a published version is never rebuilt.

### Proof rules now hold in code
- **L3 is proof only when every check was mutated and killed.** A risk sample is reported as "sampled (n of m checks)" and keeps the test open; the default mutation budget is now `full`.
- **A mutant counts as killed only when the test fails at the mutated check** (its stack names the mutated lines, or the error carries the mutated value). A failure in another step (a sleeping environment, a sign-in, a timeout) is run once more, then reported as inconclusive, never as a kill.
- **Proof is bound to the code it ran against.** Every gate records a hash of the test's file and the shared generated code; a hand fix, a plan change or a plugin upgrade that changes that code reopens L3–L5 for the tests it touches.
- **L4:** a failed repetition since the last code change keeps the test open; a later passing run no longer hides it.
- **L5** closes only with build evidence for that Tosca session (`t2p compare --build-evidence`), and with the plan's parity window (`parityRuns`) when set. **L6** reads "n/a (Tosca passed)" where Tosca had no failure; `migrated` means L1–L5, and L6 where Tosca failed.
- **`verify` exits 1** on a failed stability repetition or an inconclusive mutant.
- **`t2p accept --test <name> --reason <text> [--by <role>]`:** an owner's acceptance of an open test, listed in the report with its reason and voided by a code change. The ledger is never edited by hand.
- **`t2p report --strict` and `t2p compare --strict`** exit 1 while anything is open or different: a cut-over gate for CI.
- **`verify --resume`** continues a stopped run: the ledger is saved after every test, and tests already proven on the current code are skipped. The time estimate uses the project's own measured run time.
- Each verify phase writes to `migration/runs/<phase>` (in `.gitignore`): verify no longer cleans the project's own `test-results/`, and one phase no longer wipes another's traces.
- The report's next step per cause is specific (for example "compare the failed Tosca step" for a different verdict, instead of "run t2p results").

### Security
- **CI publishes an artifact only after a clean secret scan** (GitHub Actions: `steps.scan.outcome == 'success'`; Azure DevOps: a variable the scan sets). Before, a flagged artifact was still uploaded.
- In CI, the secret scan fails when password variable names are known but no value reached the job (it would check nothing).
- **A password typed as plain text into a password field is not copied** into the model, the code or git: it becomes a step variable, and the report asks to rotate it.
- `extract` and `results` refuse a plain `http://` MCP address on another machine (the Tosca token travels with every call) unless `--allow-insecure` is passed.
- Mutant copies are ignored by a normal test run (`testIgnore` unless `T2P_MUTANT` is set), so a teammate's run never picks one up.

### The sign-in password
- A test whose name says it types a wrong password (invalid, wrong, rejected) keeps its own step variable whatever its checks say, and never gets an account's password. Before, such a test with no error check got the account password and passed where Tosca failed.
- For an ordinary sign-in step, the substitution of the persona account's password is stated as an assumption, in the review note and in `changes.md`.

### Install and upgrade
- The installers check the SHA-256 always (`NO_CHECKSUM=1` / `-NoChecksum` only for a zip you built yourself), install the new version before removing the old one and put the old one back if the install fails, keep the last two earlier versions, pick the highest version by number on Windows, and remove the plugin with `--uninstall` / `-Uninstall`.

### Found by the 1.0.0 lab proof
- A blocked test (a missing variable) no longer counts as unstable, and is "not comparable" in `compare`, never the same as a Tosca failure.
- Stack paths that contain spaces are read whole, so a mutant killed at its check is counted as killed.

### Known limits, stated as limits
- Tosca's "Continue" failure setting is generated with hard asserts (no `expect.soft`); L6 is not comparable there.
- Blueprint A keeps each Tosca step in the test (a faithful transcript); shared business flows for A, readable expression helpers and the BDD wording fixes are planned for 1.1.0.

## 0.3.0 (2026-11-13, pre-LTS; superseded by 1.0.0)

From a converter to a migration product: an analysed plan, an enterprise framework, and proof per test.

### Journey
- `t2p doctor` detects the route (R1 same machine, R2 snapshot, R3 remote MCP), Commander's MCP port and the toolchain. It asks nothing it can detect.
- `t2p inventory`: counts, platform, failure settings, missing TCPs, construct coverage measured with the generator, and a time estimate.
- `t2p analyse`: the design per Tosca signal, personas, a decision per TestCase (Move, Keep, Retire, Exclude) and level debt from Pega facts. It also writes two architecture prototypes made from the user's own TestCases, and the proposed structure computed by generating in memory.
- `plan.json`: one schema for the plan decisions (architecture, project name, CI, session, mutation budget, environment, configuration assignment, exclude, include), applied by generate.
- The skill shows the journey (done / now / next / later) after every step, and asks at most two rounds of four questions, each with a recommendation.
- Open items: Claude runs every proof it can itself; what is left is one plain question per cause (what the test needs, where the value goes, who has it), never a list of variable names. Credentials stay with the user.

### Framework
- **Blueprint A, layered:**
  - screens with constructor locators, flows, data modules named after the Tosca values, and one spec per business area;
  - one Playwright project per ExecutionList configuration;
  - `changes.md` records every departure from Tosca.
- **The Pega layer:**
  - fields by label-derived test id, case view, tables, waits;
  - sign-in with an identity check, `storageState` or login per test, persona switches (`as(persona)`);
  - a Tosca sign-in step (one user field, one hidden password) uses the password of this worker's persona account with that user name, as Tosca signs in (no extra variable, and a review note says so). A step with several hidden values (change password) and a test that expects a rejection (its name and one of its checks say so; tagged `@t2p-negative`) keep their own step variable;
  - a Tosca value that holds only the application host and starts a page address (for example `PEGA_Origin` in a kept sign-in block) takes the origin of the environment file, so the same project runs on every environment (`TEST_ENV`); `changes.md` records it;
  - one operator per pool entry: two entries with the same user name stop the run before any sign-in (Pega keeps one session per operator);
  - the environment gate and the rendering contract;
  - `enterSecret`, and a secret scan with a self-test;
  - lint rules (no raw selectors in specs, no `process.env` outside `src/config`, skips need a reviewed exception).
- **Blueprint B, BDD on A (playwright-bdd 9.2.1):**
  - declarative scenarios: Given sign-in, one When business flow with a data table of Tosca values, one Then per Tosca check;
  - Scenario Outlines for data rows, with the Tosca names as test titles;
  - a test that is one reused block (a kept sign-in) shows the block's steps in Tosca order, so its checks are visible Then steps; attribute checks read as "the <field> <attribute> is …";
  - dates and common Tosca patterns in plain words, converted back exactly;
  - the same proof levels as A.
- **Existing projects:**
  - `t2p detect-target` (a static profile with evidence and confidence; conflicts and advice);
  - generation into the project's own layout, extending its fixture;
  - changes to its own files only as patches applied on yes (`t2p apply-patches`);
  - the 1.44 version floor, proven by compiling;
  - in-place upgrade of 0.2.1 flat projects.

### Proof
- **Levels:** L1 builds, L2 every Tosca check present (moved checks counted where they run), L3 every check mutated once (risk: the last check, and every check of a test with level debt; full: every check), L4 stability, L5 same verdict as the latest Tosca run, L6 same failed step.
- **`verify`:**
  - names every missing variable before a run;
  - reports configuration gaps as blocked;
  - exits 0, 1 (failed), 3 (blocked only) or 2 (usage).
- **Mutation of reused blocks:** checks in the flows a test calls are mutated too. A check that the test never reaches (a Tosca If branch it does not take) is shown as "not run by this test", proven by a forced error, never counted as weak. Every mutated file is journaled outside the project: a stopped run (Ctrl-C, a cancelled CI job, a closed terminal) is undone at once or at the start of the next verify, before anything is listed or run, and two verify runs never mutate one project at the same time.
- **`compare`:** compares each TestCase with its own latest Tosca run, warns when the runs are days apart, and keeps the build evidence (`--build-evidence`).
- **`report`:** a proof table, closed and open counts, open items by cause (blocked causes in plain words), blocked tests, the build evidence, and review notes with what to do. A TestCase whose name promises a negative outcome while none of its checks looks for an error gets a note for the test owner.

### CI
- GitHub Actions (with Dependabot) and Azure DevOps templates, plus `docs/ci.md`. Stages: checks, tests (pull request: the changed tests 3 times in A, all scenarios once in B; nightly and manual: sharded; after a deployment: one project), and merged reports.
- The secret scan proves itself first. A shard takes its own slice of every account pool (`T2P_SHARD`). The CI image must match `@playwright/test` (`check-ci`).
- Azure DevOps templates use the canonical task input names and validate against Microsoft's published pipeline schema (all 8 variants).
- Account pools and shards are proven end to end against a local stand-in for the Pega sign-in: two workers with two accounts at the same time, two shards with separate slices, too many shards and a shared account stopped with their cause.

### Fixes found by the proofs
- Passwords passed into reused blocks through business parameters are now entered as secrets.
- Generated scripts keep their shebang.
- Level debt reaches the ledger.
- The project root does not depend on ESM or folder depth.
- A kept Tosca sign-in on Pega no longer goes to the host that was in Tosca when the snapshot was made: it uses the environment file's origin (found on the PLR lab after the move to a new host).
- `generate` without `--plan` or `--analysis` reuses the project's own `migration/plan.json` and `migration/architecture.json`; before, a re-run fell back to a project without the Pega layer and lost the proof of every test (found on the PLR lab).
- On Windows, `extract` no longer stops when a virus scanner or the search indexer holds a snapshot file for a moment: it retries, then writes the file in place (found by the Windows run of the suites).
- On Windows, the paths that `detect-target`, the ledger and the report show use `/`, as on macOS and Linux (found by the Windows run of the suites).

## 0.2.1
- Tosca verdict comparison (`t2p results`, `t2p compare`); the conversion is unchanged from 0.2.0.
