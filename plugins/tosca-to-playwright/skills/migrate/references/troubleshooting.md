# Troubleshooting

| Problem | What to do |
|---|---|
| `MCP_LOCAL_AUTH_TOKEN is not set` | The extractor runs in a shell without the token. Check in PowerShell whether it is set: `if ($env:MCP_LOCAL_AUTH_TOKEN) {'set'} else {'missing'}`. If it is missing, the user sets it as a user environment variable as the Tosca MCP setup describes, then restarts Claude. Never paste the value into the chat. |
| `connection failed` | Commander is not open, the MCP add-in is off, or the port is different. `t2p doctor` finds the port of the running Commander; otherwise read it in Project > Options > McpServerAddIn and pass `--url http://localhost:<port>/mcp`. Without Commander on this machine, use route R2 (a snapshot from the Tosca machine), or R3 (a remote MCP host) when the client approved it. |
| `no answer within … ms` | Commander is busy. A running ExecutionList blocks MCP until it ends (field, Patch 1). Wait, then run the same `extract` command again: it resumes. |
| `HTTP 401/403` | The token is not accepted. Set it again from the Tosca MCP setup; never paste the value into the chat. |
| Snapshot `consistent: false` | TestCases were added or removed during the read. Extract into a new folder. |
| A test fails with `t2p unresolved: …` | The construct has no verified equivalent (semantics.md). Write the code, or record it as not migrated with the reason. |
| Check-count mismatch | A Tosca Verify/WaitOn has no assertion, or an assertion has no Tosca source. Fix the generated or edited code until the counts match. |
| A `.t2p-new` file appears | You or the team changed that file. Merge the relevant parts by hand, then delete the `.t2p-new` file. |
| Locator matches 0 or many elements | Check the Tosca identification in `migration/model.json` and the live DOM. Use a more specific role, test id or container. |
| Secret missing at run time | The test is reported as blocked with the variable's name. Set it in `.env`, the shared lab file (`DOTENV_PATH`) or the CI secret store, then run the test again. |
| `the target is an existing Playwright project: run t2p detect-target ... first` | Run `t2p detect-target --target <dir>`, review `migration/target-profile.md`, then generate again. |
| `@playwright/test <x> is below the supported floor 1.44.0` | Upgrade @playwright/test (recommended), or pass `--accept-version` to generate anyway; that output is not proven. |
| `apply-patches` lists a file under `refused` | The file changed after generate made the patch. Run generate again, review the new diff, then apply. |
| `bddgen` reports a missing step definition | A feature step has no matching definition in `steps/`. Fix the wording in the feature, or add the step; never delete the step. |
| `check-ci: ... uses the Playwright image v<x>` | The pipeline's image and @playwright/test differ. Update both in the same change. |
| `SECRET FOUND in <file>` | A password is in a report or trace. Do not share the artifact. Find the step that wrote it (a `fill` of a secret), enter it with `enterSecret` or `t2p.fillSecret`, then rotate the password. |
| `ConfigurationError: Configuration file missing ... set TEST_ENV` | Set `TEST_ENV` to one of the environment files the message lists. |
| `Persona "<x>" has <n> account(s) but worker <w> needs account <m>` | Too many workers or shards for the accounts: add persona accounts, or lower WORKERS or the shard count. Reported as blocked. |
| `verify` exits 3 | Nothing failed, but tests are blocked by a missing variable or account. The report's "Blocked by configuration" names what to set. |
| `verify` exits 1 with "nothing could be checked" | The project's dependencies are not installed: run `npm ci` there first. |
| Tosca on a VM, repo on the host | Extract on the VM, then copy the snapshot folder or commit it to a branch. Generate and run where the application is reachable. |
| `Persona "<x>" is not configured: set a different user in <VAR>; accounts <a> and <b> have the same user name` | Two accounts of one persona pool are the same Pega operator. Pega keeps one session per operator, so parallel workers would sign each other out. Give each pool entry its own operator, or remove the duplicate entry. |
| `the Tosca step value "<name>" is a password; set environment variable T2P_SECRET_STEP_<NAME> or this worker's persona account with the user name of this step` | Tosca types a hidden password next to a user name. In a plain sign-in step, configure the persona account with that user in the environment file (its password variable serves; with parallel workers, each worker uses only its own account). A test tagged `@t2p-negative` (it expects a rejection) and a step with several hidden values (change password) always need the step variable: the value Tosca types is the test owner's to give. |
| The report says "the name says … but none of its Tosca checks looks for an error or a rejection" | The Tosca TestCase does not check what its name promises. The migrated test does what the Tosca steps do. Ask the test owner; if Tosca is wrong, fix it there and run the migration again. This note does not block closing. |
| Azure DevOps rejects a task input | The templates use the canonical input names from the published schema (`itemPattern`, `targetPath`). An older agent that rejects them needs an agent update; report the agent version. |
