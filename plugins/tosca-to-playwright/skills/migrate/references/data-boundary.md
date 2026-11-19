# Data boundary: what tosca-to-playwright reads, writes and sends

This page supports a client's decision to allow the plugin and Claude Code on a Tosca workspace. It describes the 1.0.x LTS line (current: 1.0.1). If something here is unclear, treat it as "not allowed" until it is clarified.

## Reads (Tosca, read-only)
- **Access:** only through Tosca Commander's MCP server: local (default), or a remote MCP host (route R3, `--url` or `T2P_MCP_URL`) only when the client approves it; the token then travels over the network, so the CLI refuses a plain `http://` address on another machine unless `--allow-insecure` is passed. The plugin calls read tools only, and the client code refuses any other tool: `get_workspace_info`, `get_object_info`, `get_attributes`, `list_assets`, `get_automation_object`, `list_test_configuration_parameters`, `list_available_tasks`. Nothing is created, changed or run in Tosca.
- **Objects read in the chosen scope:** names, folder paths, types, attributes, test step values, module identification, Test Configuration Parameters (TCPs) and ExecutionList structure.
- **Secrets:** values of type Password or Secret (step values, attributes, TCPs) are replaced by `<t2p:secret>` before they are written. A value that is only a reference (`{CP[...]}`, `{B[...]}`) is kept as a reference. A password typed as plain text into a password field is not copied either: generation replaces it by a step variable (`T2P_SECRET_STEP_<NAME>`) and the report asks to rotate it. The snapshot folder on the Tosca machine still holds what Tosca holds: keep real credentials out of plain step values.
- **Run results** (`t2p results`): TestCase verdicts, session id, start time and the names of failed steps. Logged step values are never read.
- **Token:** the MCP token is read from the `MCP_LOCAL_AUTH_TOKEN` environment variable. It is never printed, logged or written.

## Reads (Pega, optional, read-only)
- **Access:** only through the Pega plugin (Infinity Authoring) the user has signed in, after a check that it reaches the environment the tests run against.
- **Read:** the application name and version, case types, personas and access roles, decision tables, declare expressions and PegaUnit test counts. They are written to `migration/pega-facts.json`.
- **Never:** no rule, case or data is created or changed.

## Reads (an existing Playwright project)
- `t2p detect-target` reads the project's files (package.json, config, tsconfig, lint, CI files, test code) statically. With `--probe`, and only on the user's yes, it runs `playwright test --list` with its output in a temporary folder.

## Writes
- **Snapshot folder** (resumable) with the objects above.
- **Target repository:** generated code and `migration/` (inventory, plan, ledger, reports; verify's run outputs go to `migration/runs/`, which is in `.gitignore`). These files are meant to be committed; they carry the Tosca workspace name, TestCase names and folder paths, which are client-internal names: commit them only to the client's own repository. In an existing project the project's own files change only through patches in `migration/patches/`, applied on the user's yes.
- **CI files** (when the plan names a provider): a pipeline file and `docs/ci.md`. The plugin never pushes, creates repositories or contacts the CI provider.
- **Never:** passwords or tokens in generated code, test data or reports. Secrets are resolved at run time from environment variables or the CI secret store.

## What reaches the AI model
- Claude Code sends to the model what the agent reads into its context: command output (counts, file lists, error messages, report summaries) and the files it opens (generated code, reports, and snapshot files when it inspects them).
- Snapshot files can therefore reach the model, with secrets already replaced.
- **Keep production data out:** do not migrate a workspace that contains production or personal data in its test step values. Tests should use synthetic data (GDPR/AVG).
- Where the model runs and what is retained follows the client's Claude plan and its data settings (for example an organisation's commercial terms). The client's own approval process decides whether that is acceptable.

## Network
- localhost: Commander's MCP server (or the approved remote MCP host on route R3).
- The npm registry or the company mirror (packages).
- The application under test (test runs).
- The Playwright browser download host, only when browsers are downloaded.
- The plugin sends no telemetry.

## Owner responsibilities (client side)
- A Tosca workspace copy or a read-only user for extraction.
- Test accounts per persona, without production rights.
- Approval of AI use on the workspace before the first run.
