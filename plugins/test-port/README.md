# test-port (1.0.4 LTS)

A Claude Code plugin that migrates Tricentis Tosca Commander test suites to a Playwright Test (TypeScript) framework that the team owns afterwards, with a proven layer for Pega Platform™ and Pega Infinity™ applications. It has three parts:
- a skill (`/test-port:migrate`);
- a zero-dependency Node CLI (`scripts/t2p.mjs`);
- templates, including a proven Pega Constellation layer.

It reads Tosca only through Commander's own MCP server, read-only, and installs no hooks, guards or MCP server of its own. What it reads, writes and sends: `skills/migrate/references/data-boundary.md`.

## What the user gets

| Step | Command | Result |
|---|---|---|
| 1. Environment | `t2p doctor` | Detects without asking: the route (same machine, snapshot, remote), Commander's MCP port from the running process, the token, Node, the npm registry, the proxy, the browsers. Gives numbered steps when something blocks |
| 2. Inventory | `t2p extract`, `t2p inventory` | TestCases by state (sandbox and status folders flagged), test types, platform, failure and retry settings, missing TCPs, a construct-coverage matrix measured with the generator, an estimate |
| 3. Analysis | `t2p analyse [--pega-facts]` | `architecture.md`:<br>• journey map;<br>• what each Tosca structure becomes in Playwright;<br>• a decision per TestCase (Move, Keep, Retire proposed, Exclude);<br>• level debt (business logic tested through the UI, from Pega's Infinity Authoring plugin);<br>• fixes before generating;<br>• a recommended architecture with prototypes A and B |
| 4. Plan | skill questions | At most two rounds of four questions, recommendation first, free text allowed. Detected values are stated, not asked |
| 5. Generation | `t2p generate --plan` (A: layered, B: BDD) | Screens (locators in constructors, Pega fields by label-derived test id), flows, data modules, specs per business area, and the Pega layer (sign-in with an identity check, gate, case view, tables). Moved checks are recorded; every departure is in `changes.md` |
| 5b. Existing project | `t2p detect-target`, `t2p apply-patches` | A static profile of the project; generation into its own layout; changes to its files only as patches applied on yes; 1.44 floor; 0.2.1 upgrade in place |
| 6. Proof | `t2p verify --run --stability 2 --mutate-checks full`, `t2p results`, `t2p compare --build-evidence`, `t2p report [--strict]`, `t2p accept` | L1 builds, L2 every Tosca check present, L3 every check mutated once and killed at that check, L4 repetitions pass, L5 same verdict as Tosca on the same build, L6 same failed step. Proof counts only on the code it ran against. Terminal status per test, open items by cause, owner acceptances and the build evidence in `report.md` |
| 7. CI | plan `ci` | GitHub Actions or Azure DevOps pipeline and `docs/ci.md`: checks with the secret scan's self-test, PR and nightly tests with shards, merged reports scanned for secrets |

Docs: `CHANGELOG.md`, `skills/migrate/references/support-matrix.md` (proven combinations), `skills/migrate/references/data-boundary.md`, and in every generated Pega project `docs/runbooks.md` (in an existing project `<src>/docs/runbooks.md`).

## Status (1.0.0 LTS, 2026-11-17; 1.0.1 changes no code; 1.0.2 changes only generator header text, see the upgrade note; 1.0.3 fixes mutation verdicts behind symlinked folders; 1.0.4 shortens long Blueprint B flow names for Windows)

**Upgrade note (1.0.2).** The generator header changed from `tosca-to-playwright` to `test-port` in every generated file. Regenerating a project proven with an earlier version rewrites that header; the proof hash changes, so L3 to L5 reopen and must be re-proven; files you edited receive `.t2p-new` copies: the newly generated version, which differs from the earlier generated version only in that header (your edited file is left as it is). Details: `CHANGELOG.md`. The evidence below was gathered with 1.0.0 code and counts for a project only while its generated code is unchanged.

"PLR" below is the maintainer's reference lab application: a fictional Personal Loan Request app on a Pega Infinity 26.1 lab, tested with Tosca Commander 2026.1.2. It is not a client. The evidence is in the support matrix (`skills/migrate/references/support-matrix.md`).

### Proven
- **Windows VM** (ARM64, Tosca Commander 2026.1.2, Node 24.22.1): doctor, live extraction (5,409 objects in 463 s), inventory, the Tosca results read and every suite.
- **Test suites, 1.0.0 code** (the development test suites are not part of this repository, so these results cannot be reproduced from it): macOS unit 44/44, e2e 63/63, account pools 8/8, constructs 38/38, a second workspace style 77/77, existing projects 39/39 (with the 1.44 floor); Windows unit 42/42 and e2e 63/63; the remaining suites run identically on macOS (results above).
- **PLR lab, 1.0.0 code, both architectures** (Pega Infinity 26.1 Constellation, Playwright 1.65.0; Tosca run on the same lab host the same day; 20 TestCases in scope):
  - **A (layered) and B (BDD):** 19 of 20 closed in each.
  - 16 migrated at L1–L5: L3 every check mutated once and killed at that check (104 of 104 in each, no inconclusive mutant), L4 stable in 2 repetitions, L5 the same verdict as Tosca with build evidence (the PLR rule versions, read live through Pega's Infinity Authoring plugin, all older than both runs). L6 is n/a: Tosca had no failures on these tests (the e2e fault run proves L6).
  - 1 covered by the gate project; 1 template definition; 1 sandbox TestCase excluded.
  - **Open: LoginWithInvalidPassword**, blocked until the test owner gives the wrong password it types (`T2P_SECRET_STEP_PASSWORD`). Its name says it types a wrong password, so it never gets an account's password. In Tosca it fails at its own check that the sign-in was accepted; the report gives the test owner a note.
- **Defects the 1.0.0 proof found and fixed:** a stopped run could leave a mutant that the next run listed; a kept Tosca sign-in went to the host frozen in the snapshot; a re-run of `generate` without `--plan`/`--analysis` lost the Pega layer; a mutant that failed elsewhere counted as killed; paths with spaces hid the failing line; a blocked test counted as unstable and as the same verdict as a Tosca failure.
- **CI:** the GitHub Actions template ran green on GitHub-hosted runners for A and B on the fixture app.
  - Stages: checks, then tests, then the merged report.
  - The secret scan's self-test found 3 of 3 planted secrets, and 0 secrets were in any artifact.
  - A manual run of one project ran exactly that project.
- **Existing projects:**
  - detect-target profiles 5 kinds of project correctly;
  - A and B migrate into a project through patches applied on yes; the project's own tests keep running, also without `TEST_ENV`;
  - a changed file refuses its patch;
  - Playwright 1.44.1 (CommonJS, NodeNext) compiles and lists the migrated code;
  - a 0.2.1 flat project is upgraded in place.

## Maintenance window (best effort)
- **What it covers:** Tosca Commander 26.1.x with its MCP add-in; Pega Infinity 26.1 Constellation; @playwright/test 1.65.x (migrated code compiles from 1.44); playwright-bdd 9.2.1; Node.js 22 and 24; Windows 11 and macOS.
- **LTS line:** plugin 1.0.x (this plugin has no separate skill version), 12 months from 2026-11-17 (1.0.0 LTS release); current plugin 1.0.4.
- **What gets a patch release (1.0.x):** security and correctness fixes only. A published version is never rebuilt: every change gets a new version number and its own CHANGELOG entry.
- **A new Playwright minor:** taken in through the generated Dependabot canary and `npm run check` (`check-ci`), then recorded in the support matrix.
- **Install and update:** from the `devran` marketplace (`claude plugin marketplace add devran-ai/skills`, then `claude plugin install test-port@devran`); the catalog becomes installable with the first promoted release.
- **Issues:** open an issue in the Devran skills repository (https://github.com/devran-ai/skills) with the command, its output and `migration/report.md` (no client data).

### Not yet in this release
- Tosca's "Continue" failure setting: generated with hard asserts (no `expect.soft`), so L6 is not comparable for those checks.
- Azure DevOps on a real agent pool: Azure DevOps templates validate against Microsoft's published pipeline schema (all 8 variants); run the first pipeline on your own agent pool before cut-over.
- An API test layer: built when a client's migrated tests use API modules. On PLR every API module is the environment ping, which the gate project covers.
- Then steps for the checks inside a reused block that a scenario consists of (BDD); the scenario lists those checks as a comment.
- Requirement tags and a traceability export.
- TDS and Tosca table conversion: these steps are generated as failing tests with their reason and converted by hand.
- Typed environment files generated from TCPs; the environment file is filled from the TCPs by the agent.
- Account pools on a real Pega with more than one operator: proven against a local stand-in for the Pega sign-in (two workers, two shards, a shared account stopped); the PLR lab has one operator.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this plugin. When you share it, changed or not: include `LICENSE.txt`, mark the files you changed, and keep the copyright and attribution notices. No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).

See `NOTICE.txt`. Independent project: not affiliated with, endorsed by or sponsored by Tricentis GmbH, Pegasystems Inc., Microsoft Corporation or Anthropic, PBC. Tricentis and Tosca are trademarks or registered trademarks of Tricentis GmbH; Pega, Pegasystems, Pega Platform and Pega Infinity are trademarks or registered trademarks of Pegasystems Inc.; Playwright and Microsoft are trademarks of Microsoft Corporation; Claude and Claude Code are trademarks of Anthropic, PBC. The names are used only to describe compatibility.
