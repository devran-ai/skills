# Support matrix (1.0.x LTS; evidence from the 1.0.0 code, unchanged in 1.0.1; 1.0.2 changes only the generator header text: regenerating a project proven with an earlier version reopens L3 to L5, see the 1.0.2 upgrade note in CHANGELOG.md; 1.0.3 fixes mutation verdicts behind symlinked folders; 1.0.4 shortens long Blueprint B flow names for Windows)

"Supported" means a combination that has run, with its evidence. Everything else is **to verify**: it is expected to work but has not run yet. Prove it at the site before relying on it.

## Proven

| Area | Combination | Evidence |
|---|---|---|
| Tosca | Tosca Commander 26.1.2 (ARM64 Windows VM, Windows 10.0.26200), MCP add-in, route R1 and R2 snapshot | Live extraction of 5,409 objects; resumed extraction equals a fresh one (offline suite) |
| Pega | Pega Infinity '26.1, Constellation UI, one lab application | Pega layer self-tests; contract in 4 page states; 16 migrated TestCases L1–L5 in A and B on the 1.0.0 code (104 of 104 mutants killed at their check in each, build evidence recorded) |
| Playwright | @playwright/test 1.65.0, Chromium | All lab and suite runs |
| Playwright floor | @playwright/test 1.44.1 with TypeScript 5.4.5, CommonJS, NodeNext | Migrated code compiles and lists in an existing project (compile proof, not a run) |
| BDD | playwright-bdd 9.2.1 | PLR in B on the 1.0.0 code: 104 of 104 mutants killed, same verdicts as Tosca |
| Node.js | 22.23 on macOS; 24.22.1 on the Windows VM | Every suite and lab run of 1.0.0 |
| OS | macOS (Darwin 27.2): generation and runs; Windows 11 on an ARM64 VM: doctor, extraction, inventory, the results read and every suite (unit and e2e on the 1.0.0 code) | Build record |
| CI | GitHub Actions on GitHub-hosted runners with the Playwright image v1.65.0-noble (fixture app, A and B) | Green runs: checks, tests, merged report, secret scan 0 findings |
| Existing projects | TypeScript ESM with its own fixture and projects; CommonJS on 1.44.1; monorepo and BDD projects detected | Existing-project suite |
| Tosca constructs | Tables (Constraint, Select), {CALC}, {TDS}, API requests: generated as failing tests with their reason. SAP and mobile: Keep, not generated. Missing TCPs: reported with a configuration suggestion. Recovery and CleanUp: notes | Constructs suite (fixture workspace) |
| Workspace styles | A second workspace in another style: folders 3 levels deep, names with special characters, identification by technical Name, ClassName and InnerText, nested blocks with parameters passed through two levels, buffers across pages, 4 template rows, two configurations, Dutch labels | Style suite: A and B pass, every check killed by mutation |
| Account pools and shards | Two workers with two accounts at the same time; two CI shards with separate slices; too many shards and a shared account stopped before any sign-in | Pool suite, on the shipped Pega layer against a local stand-in for the Pega sign-in |
| Azure DevOps (template) | All 8 pipeline variants (Pega or not, A or B, with or without secrets) | Valid against Microsoft's published pipeline schema (v1.261.1) |

## To verify
- A run of the Azure DevOps pipeline on the client's agents (the template is schema-valid; run the first pipeline on your own agent pool before cut-over).
- Parallel workers on a live Pega with two or more operators per persona (proven against the local stand-in; on Pega, one session per operator is the documented behaviour).
- Pega Traditional UI (`data-test-id`), SSO sign-in, attachments, DX API data setup, tables on a live Pega grid.
- Runs below Playwright 1.65 (1.44 is proven by compile and listing only).
- Other Tosca versions, other browsers, GitLab and Jenkins pipelines.

## Not supported
Tosca's "Continue" failure setting as soft checks: generated as hard asserts, so L6 is not comparable for those checks (planned for 1.1.0).
Non-web engines (SAP, mobile, desktop) are classified and reported, not converted. Also not supported: Selenium or Cypress targets, the reverse direction, writes into test-management tools, load testing and security testing.
