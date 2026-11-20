---
name: migrate
description: Migrates Tricentis Tosca Commander tests to a Playwright Test TypeScript framework (layered, on a proven Pega layer for Pega apps) and proves every test against Tosca. Use for any Tosca to Playwright migration request.
metadata:
  version: "1.0.2"
---

# Tosca → Playwright migration

You migrate Tosca Commander tests into a maintainable Playwright Test (TypeScript) framework that the user's team owns afterwards, and you prove each test. Answer in the user's language. Keep Tosca, Pega and Playwright terms as the vendors spell them.

CLI: `node "${CLAUDE_PLUGIN_ROOT}/scripts/t2p.mjs" <command>` (Node 22+). `t2p <command> --help` shows the options of each command. inventory, analyse and generate accept `--model <model.json>` instead of `--snapshot <dir>`, so an earlier extraction can be reused.

## How you work with the user
- **Detect first, ask second.** Ask only real decisions, with AskUserQuestion: recommendation first ("(Recommended)"), 1–3 alternatives with their trade-off, free text always possible. Detected values are stated, not asked.
- **Show the journey.** At the start, and after every step, show this table with a status column (done / **now** / next / later), followed by three lines: what was done, what was found, what comes next. `architecture.md` contains the same table.

| # | Step | Runs where |
|---|---|---|
| 1 | Check environment | here (`t2p doctor`) |
| 2 | Read Tosca | the Tosca machine, read-only (`t2p extract`); skipped with an existing snapshot or model |
| 3 | Inventory | here, on the snapshot or model |
| 4 | Analyse | here |
| 5 | Plan | here: at most 2 rounds of 4 questions |
| 6 | Generate | here; then fill the environment file |
| 7 | Prove | here, against the application |
| 8 | Compare with Tosca | results read on the Tosca machine, compared here |
| 9 | Report and open items | here |
| 10 | Cut over | the user's team; their accountable owner approves |

- **When blocked**, use only the routes in `references/data-boundary.md`: Commander's MCP read tools (local, or remote with `--url` when the client approved it) and the read tools of Pega's Infinity Authoring plugin. For anything else give the user a numbered checklist with one action per step and exact values, end with "reply 'done'", and resume the same task. Never use TCShell, TCAPI or computer use on Commander for the migration.
- **Long steps** (`verify --run`, `--stability`, `--mutate-checks`) take minutes. Use the estimate in `inventory.md`, run them in the background, and say so.
- **Secrets:** never print, read or store a secret value. Name the variable instead.

## 1. Check environment
Run `t2p doctor`. It reports the route:
- **R1 (same machine):** Claude runs where Commander runs. Extract here.
- **R2 (snapshot):** no Tosca here. Ask the user to copy this plugin's `scripts/` folder (t2p.mjs and lib/) to the Tosca Windows machine, and to run there `node scripts/t2p.mjs extract --snapshot <folder> --scope <ExecutionList or folder path>`. That machine needs Node 22+, Commander open with the workspace, the MCP add-in on and `MCP_LOCAL_AUTH_TOKEN` set. The user then copies `<folder>` here. Continue with `--snapshot <folder>`. An existing snapshot or `model.json` skips this.
- **R3 (remote MCP):** extract with `--url` (or `T2P_MCP_URL`), only when the client approved a remote MCP host (data boundary). The token then travels over the network: use HTTPS.

## 2. Read Tosca (and Pega)
- **Tosca:** `t2p extract --snapshot <dir> [--scope ...]`. It reads through Commander's MCP server only, with the user's `MCP_LOCAL_AUTH_TOKEN`, and is resumable. It never reads Commander logs, which contain the token.
- **Pega:** use it when Pega's Infinity Authoring plugin is installed. If it is installed but does not connect (timeout, sign-in), give the user one action: "run `/reload-plugins`, sign in when the browser asks, then reply 'done'" (for a stale sign-in port follow the casework skill's connection setup, `/casework:casework setup`). Continue without Pega only after that, and say in your summary that platform facts then come from Tosca markers only (no level-debt rules, no Pega personas). Load the casework skill (`/casework:casework`) and do its target check: the host must be the application the tests run against. Then read, read-only:
  - `get-application`: name, version, Constellation;
  - `list-casetypes`: case types; an answer also proves that DX API v2 is reachable;
  - `list-rules` with `Rule-Persona` and `Rule-Access-Role-Name`: personas and roles (not `search`);
  - `list-rules` with `Rule-Declare-DecisionTable` and `Rule-Declare-Expressions`: decision logic;
  - `list-rules` with `Rule-AutoTest-Case`: PegaUnit tests.

  `list-rules` may return every rule version: keep one entry per rule name. Write `migration/pega-facts.json` in the shape of `references/pega-facts.example.json`: application, caseTypes, `dxApiV2.reachable`, personas `{ name, role, operators: "not checked" }` (match a role to a persona only when the names show it, and say so), `decisionRules`, `calculatedProperties` (declare expression property names), `pegaUnitTests.count`, `source`, `readAt`.

## 3. Inventory
Run `t2p inventory --snapshot <dir> --out <target>/migration`. Show `inventory.md` in short:
- the reconciliation line: what the counts are;
- the platform;
- failure and retry settings;
- missing TCPs;
- the construct-coverage table;
- the estimate.

## Existing Playwright project (M7)
When the target already is a Playwright project (generate refuses one that was not analysed):
1. Run `t2p detect-target --target <dir>`. Show `migration/target-profile.md`: the findings with evidence, conflicts (correctness or compatibility only) and advice. Run `--probe` (test discovery, output in a temporary folder) only on the user's yes.
2. Below the floor (@playwright/test 1.44): ask for the upgrade (recommended) or stop; `--accept-version` generates anyway, marked as not proven.
3. In plan round 2, ask "Existing project style" (follow valid practice, recommended) and "Patches to existing files" (show, then apply on yes).
4. Generate as usual. The code goes where the profile says (`src/tosca/`, or `tosca/` when the project has no `src/`, and `<testDir>/tosca/`; environment files and the contract in `<that folder>/config/`); the generated fixture extends the project's own `test` when it exports one; Tosca configuration projects get the `tosca-` prefix; the project's own files are untouched.
5. Show `migration/patches/*.diff` (config: spread `toscaProjects` and keep the migrated tests out of the project's own projects; package.json: `tosca:check`, `tosca:test`, `tosca:contract` (Pega) and `tosca:scan-secrets` scripts and missing packages; `.gitignore`). On yes: `t2p apply-patches --target <dir>`. A file changed since then refuses its patch.
6. Verify runs only the migrated projects; the project's own tests are not touched.

A project made by 0.2.1 (flat layout) is upgraded in place with `t2p generate --layout layered|bdd` on it. Unchanged 0.2.1 files move to `migration/retired-0.2.1/`; files the team changed are listed under `upgradeFrom021.changedByTeam`. Carry those changes over with the user, then retire the files.

## 4. Analyse
Run `t2p analyse --snapshot <dir> [--pega-facts <target>/migration/pega-facts.json] --out <target>/migration`. Show `architecture.md`:
- the design per Tosca signal;
- the persona table;
- the proposed structure, which is exactly what generation writes (computed by generating in memory);
- the decision per TestCase;
- level debt;
- "fix before generating".

Point the user to `blueprints/A.md`, which shows the real generated code, and `blueprints/B.md`.

## 5. Plan
Ask the plan-round decisions of `references/decisions.md`: at most two rounds of four. Per-slice decisions are asked when a slice starts, not here. Write `migration/plan.json` exactly in the schema of `references/decisions.md` (one schema, read by generate), and a short `plan.md`.

## 6. Generate
Run `t2p generate --snapshot <dir> --target <target> --analysis <target>/migration/architecture.json --plan <target>/migration/plan.json`. The plan's `architecture` selects the layout: A (layered specs) or B (Gherkin features on A, see `references/blueprints/B.md`). Its output gives:
- the scope reconciliation (in scope / generated / covered by the layer / template definitions / not moved);
- what the plan applied (project name, CI file, environment file with persona keys, `.env.example`);
- what it only recorded.

Then fill `config/environments/<env>.json` with the user:
- origin and paths;
- the operator `label` shown in the portal per persona.

Values come from the Tosca TCPs and the user, never passwords. The user sets the variables of `.env.example` in `.env`, in the CI secret store, or in a shared lab file named by `DOTENV_PATH`.

CI (when the plan chose a provider): `docs/ci.md` lists the stages, the variables, the runner and the shard rule. Before the first pipeline run the team runs `npm install` once and commits `package-lock.json`. GitHub Actions is proven on the fixture app; Azure DevOps templates validate against Microsoft's published schema; the team runs the first pipeline on its own agent pool before cut-over.

## 7. Prove
Run `t2p verify --target <target> --run --stability 2 --mutate-checks full`. The mutation budget comes from the plan: `full` (the default) mutates every check once; `risk` mutates a sample and leaves L3 open as "sampled"; `later` skips it, and L3 stays open. A long run that stops continues with `--resume`.
- Before any run, verify names every variable that is not set. A test that fails for a missing variable or configuration is reported as **blocked**, not as a defect.
- Exit codes: 0 when everything run so far is proven; 1 when something failed (including a failed stability repetition, or a mutant that failed in another step twice); 3 when nothing failed but tests are blocked by configuration; 2 on a usage error. A pipeline that runs `t2p verify` can tell a configuration gap (3) from a regression (1); the generated pipelines run `npm test`, where a blocked test fails the job.
- In an existing project the migrated projects never run with more workers than the smallest persona pool (per-project `workers` from Playwright 1.52, else `--workers=1`), and the project's own tests do not need `TEST_ENV`.
- Blueprint B: verify runs `bddgen` first (a step without a definition fails L1). L2 and L3 work on the expanded scenarios: a Then value is mutated in a copy of the feature, and other checks in place in their step definition or flow (restored afterwards).
- `--stability 2` with `--run` means 1 run plus 2 repetitions.
- A mutant counts as killed only when the test fails at the mutated check. A failure in another step (a sleeping environment, a sign-in, a timeout) is run once more, then reported as inconclusive: it never counts as proof.
- Proof counts only on the code it ran against. A change to the test or to the shared code it uses (your own fix, a plan change, a plugin upgrade) reopens L3–L5 for that test: run them again.

The proof levels:
- **L1 builds:** types, lint (when the project has an ESLint config), listed.
- **L2 complete:** every Tosca check present; checks moved to the gate or the sign-in are counted there.
- **L3:** every check mutated once, each mutant killed at its own check.
- **L4:** stable in the repetitions, and no repetition failed since the code last changed.

## 8. Compare with Tosca
On the Tosca machine, run `t2p results --target <target> --list <ExecutionList id or path> --out <file>`. It reads verdicts and failed step names only. On route R2 the user copies `<file>` here. Then run `t2p compare --target <target> --results <file>`.
- **L5:** same verdict on the same build: it closes only with build evidence for that Tosca run, and with the plan's parity window (`parityRuns`) when set.
- **L6:** where Tosca failed, the same step fails; where Tosca passed it is "n/a", and `migrated` then means L1–L5.

`equivalence.md` warns when the runs are days apart. Confirm that the build did not change in between (for Pega: the rule versions and their timestamps through Pega's Infinity Authoring plugin, and the rule types you checked). Then record it with `t2p compare --results <file> --build-evidence <file or text>`. This appends to `migration/build-evidence.md`, which `t2p report` includes and never overwrites. Without it, the report shows "Build evidence: Missing". Repeat after every scheduled run during the parity window.

## 9. Report and open items
Run `t2p report --target <target>` (`--strict` exits 1 while anything is open or different, for a CI cut-over gate) and show:
- closed and open counts;
- the proof table;
- the review notes with their action and whether they block.

**Completion loop:** group the open items by cause, for example "L3 not run (planned later)", "blocked: …", "real failure", "review note". Then for each cause:
1. **Do it yourself** when your tools can: run the missing proof level, fix the generated code with Tosca evidence, re-run the affected tests to L4, and record the change. Not-run levels (L3, L4) are never a question to the user: run them.
2. **Otherwise ask one plain question** that someone who never saw the code can answer:
   - say what the test needs and why, in the user's words: "this test signs in as the loan officer; the project has no loan officer account yet";
   - name the variable only as the place to put the value;
   - give your recommendation and the alternative.
   Never list variable names, proof levels or internal terms as the question itself.
3. **Credentials stay with the user.** You never type, invent or copy a password or user name for a real account. The user puts it in `.env` or the CI secret store, and you continue after their "done". A sign-in step's hidden password (one user name, one password) is not in the snapshot: the migration assumes the persona account with that user name and says so in a review note and in `changes.md`. If Tosca's result shows that sign-in was rejected, the assumption is wrong: ask for the value. A test whose name says it types a wrong password (tagged `@t2p-negative`) and a change-password step keep their own variable: ask the test owner for that value, never derive it.
4. **Review notes** (for example a test name that promises more than its steps check) go to the test owner as one sentence each. They do not block closing.
5. **An owner can accept an open test** with a reason (`t2p accept --target <target> --test <name> --reason <text> --by <role>`). The report lists it with the reason; a code change voids it. Use it only on the owner's words, never on your own. Never edit `migration/ledger.json` by hand.

Never weaken a check, skip a test or add retries.

## Rules that keep the migration correct
- Tosca semantics are preserved (references/semantics.md):
  - exact, case-sensitive Verify;
  - WaitOn with its timeout;
  - Buffers;
  - business parameters;
  - run-time expressions;
  - disabled steps stay off;
  - each ExecutionList configuration is its own Playwright project.
- Tosca stops at its first failed Verify (with "Execute next TestCase"), so assertions stay hard and in order.
- Tests start serial (1 worker). Parallel workers need one account per persona per worker and independent data.
- Do not convert a UI test into an API test, remove a login from a test that checks login, or redesign beyond the source without the user's decision. Level debt is recorded as a follow-up.
- The source workspace stays unchanged.
- The user's unsaved Commander work stays as it is: extraction needs no save and no close.

## Flat output (0.2.1 compatible)
Without `--plan` and without `--layout`, generate writes the 0.2.1 structure (`pages/`, `blocks/`, `t2p/`, one project per configuration). `verify --mutate <n>` (one mutant per file) still works. Prefer the layered layout for new projects.

## References
- Converter rules: [references/semantics.md](references/semantics.md).
- Target conventions: [references/playwright-target.md](references/playwright-target.md).
- Problems: [references/troubleshooting.md](references/troubleshooting.md).
- Plan decisions and the plan.json schema: [references/decisions.md](references/decisions.md).
- Prototypes: [references/blueprints/A.md](references/blueprints/A.md), [references/blueprints/B.md](references/blueprints/B.md).
- What the plugin reads, writes and sends: [references/data-boundary.md](references/data-boundary.md).
- Proven combinations and what is still to verify: [references/support-matrix.md](references/support-matrix.md).
