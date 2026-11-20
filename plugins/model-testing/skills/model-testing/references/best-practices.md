# Tosca practices: what to follow, what to recommend, what to leave to the team

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

Use this file for every design choice. Three tiers:

- **Tier 1, official.** Tricentis Tosca documentation. Follow it. A deviation needs a reason the team states.
- **Tier 2, recognised.** Tricentis knowledge base, Tricentis mcp-skills, or a field note (tested on a Tosca version, no official page found) with a stated reason. Recommend it with the reason; the team decides.
- **Tier 3, team convention.** Never enforce. Offer an example only when the workspace has no convention and the user asks.

## Contents
- First: discover and follow the workspace's conventions
- Structure and folders
- Modules and identification
- TestCases, data and reuse
- Synchronisation and verification
- Error handling, recovery and cleanup
- Configuration, TCPs and secrets
- Execution and reporting
- Requirements and coverage
- Giving UI instructions
- Sources

## First: discover and follow the workspace's conventions

Before you create or rename anything, read how the workspace already does it ([mcp-workflows.md](mcp-workflows.md) W1). Check:
- the folder layout;
- Module, TestCase and ExecutionList names, including the separator;
- the work-in-progress model;
- where TCPs and Configurations live;
- the library and Recovery setup.

Follow what you find, even when it differs from Tier 2 or Tier 3. If something contradicts Tier 1, report it as an observation with its source; never rename or move objects on your own. Only when the workspace has no convention, propose a Tier 1 default, or else a Tier 2 option, and let the user choose.

## Structure and folders
- Modules: application name and acronym > areas or functionality > parts or processes; no overlapping categories (Tier 1, [project folders](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/project_folders.htm)).
- TestCases: mirror the Requirements or TestCase-Design structure; without them, application > business process > sub-process (Tier 1, same page).
- ExecutionLists folders: Smoke, Regression, Archive; one parent folder per application (Tier 1, same page). Short, human-readable folder names (Tier 1).
- Create structure with Create Folder. A typed "create" (for example Create ExecutionList) makes an object that only looks like a folder (Tier 2, field).
- A single-user workspace can be copied in the workspaces folder to try a risky change. A multi-user workspace is copied with `TCWorkspaceCloneUtil`; a manual copy breaks it (Tier 1, [Clone workspaces](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/cloning_workspaces.htm)). A copy does not isolate the application, database or integrations the tests reach.
- Separate work in progress from approved work. Tricentis knowledge base "Tosca Best Practices - General" (KB0014209, Support Hub) describes In Work > Ready for approval > Approved, with one folder per user (Tier 2). Personal sandboxes are a common convention (Tier 3). Where Tosca's pre-execution approval is enabled, only an approvers group can approve, reject or revise TestCases; "Revise approval" sets the WorkState back to PLANNED. With qTest/Vera integration this happens there (Tier 1, [approve or reject TestCases](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/pre_execution_approval_approve.htm), [get pre-execution approval](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/pre_execution_approval.htm); 2026.1 setup in [changes and deprecations](https://docs.tricentis.com/tosca-2026.1/en-us/content/upgrade/upgrade_changes.htm)). Create new objects only in the team's work-in-progress area; ask if there is none.

## Modules and identification
- Module names: `<application> | <section> | <what the Module covers>`, renamed during the scan when the caption is too generic or too specific (Tier 1, [Module naming](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/modules_names.htm)). Some teams use ` - ` instead of `|`, for example because names end up in file names (Tier 3).
- Identification order: properties first; combine properties or identify the parent when none is unique; Index for repeated controls; anchors only outside web; images last. Use wildcards for session-based captions; Index and images break when the page changes (Tier 1, [identifiers](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/scan_identifiers.htm)).
- Never identify by generated ids or style class names that change per render; prefer stable test ids where the application has them. Count matches in every UI state (empty, filled) and confirm in XScan on one control before rolling out (Tier 2, field; follows from the official uniqueness and stability rule).
- When typing CSS selectors by hand in XScan, use single quotes inside the selector (Tier 2, field, Tosca 2026.1.1: hand-typed double quotes were stored incorrectly).
- Update, rescan or replace a Module; never delete and recreate it, because that breaks every linked TestCase (Tier 1, [update Modules](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/modules_update_or_delete.htm)). Scan or rescan when the user asks: start it through `execute_task` where the task list offers it; the scan itself runs in the XScan UI (official), with computer use where the session has it, otherwise by the user ([mcp-tools.md](mcp-tools.md) §Task effects).
- Reuse before creating: search existing Modules and their usages first, for example with the official TQL usage query (Tier 1 mechanics, [TQL examples](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tql_examples.htm)).

## TestCases, data and reuse
- Self-contained TestCases from a defined start point to a defined end point, with a worthwhile outcome; no "filler" TestCases (Tier 1, [TestCase content](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_content.htm)).
- Folders Precondition (start the app, sign in, prepare data, set Buffers), Process (sub-folders per application or business process in long flows), Postcondition (sign out, close, release data) (Tier 1, [TestCase structure](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_structure.htm)). A test never relies on a session left by another test (inferred from the self-contained rule on the TestCase content page).
- Unique TestCase names that explain the purpose, plus the application name when several applications are tested (Tier 1, [TestCase names](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_names.htm)).
- Rename TestSteps after the action they perform; the default name is the Module name, and logs and reports show TestStep names (Tier 1, [TestCase names](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_names.htm)). A verb-object style such as `OpenLoginPage` is one example (Tier 3).
- Reuse with Reusable TestStepBlocks in TestStepLibraries. Make separate libraries per application or version, and only make a block for steps that are really reused (Tier 1, [reuse](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_repetitions_and_reuse.htm)). Use repetitions for loops inside one TestCase (Tier 1).
- Block parameters are `{PL[<name>]}` with no dots in the name. `{XL[...]}` paths are not translated at instantiation in blocks that contain business parameters (Tier 1, [Reusable TestStepBlocks](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/reusable_teststepblocks.htm)). A common pattern passes Template data into blocks through a TBox Set Buffer step with `{XL[...]}` values (Tier 2).
- TestCase-Design: Linear expansion needs a StraightThrough path and swaps one instance per combination (Tier 1, [combine Instances](https://docs.tricentis.com/tosca-2026.1/en-us/content/testcase_design/instance_combinatorics.htm)). A Template must be marked as a template and linked to a data source before Create TemplateInstance (Tier 1, [TemplateInstances](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/instantiating_testcases.htm)).
- Template-generated TestCases: change the TestSheet, Template or Instances, then reinstantiate. `ChangedManually` marks hand-edited generated TestCases (Tier 1, [TemplateInstances](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/instantiating_testcases.htm)). Treat hand edits as lost on the next reinstantiation (Tier 2).
- Reuse values through Buffers: source `ActionMode=Buffer`, consumer `{B[name]}` (vendor). Buffers show in logs, so never pass secrets through them (Tier 2).
- Set `Name`, `Description` and `TestCaseWorkState` with `set_attribute`: their tasks open a native dialog that hangs Commander (vendor). `TestCaseWorkState` only if it is not read-only and pre-execution approval is off ([mcp-workflows.md](mcp-workflows.md) W4).

## Synchronisation and verification
- Use dynamic waits: WaitOn on a state (default timeout 20 s; control lookup up to 10 s); avoid static waits. If a static wait is unavoidable, it depends: TBox Wait suits a few cases, steering parameters suit one control across tests (Tier 1, [wait times](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_wait_times.htm)).
- Verify with ActionMode Verify along the flow, not in one big step at the end (Tier 1, [verifications](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_verifications.htm)).
- Run new TestCases in the ScratchBook first to find instability (Tier 1, [trial runs](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_trial_runs.htm)).

## Error handling, recovery and cleanup
- Recovery Scenarios handle unexpected events. CleanUp Scenarios run only when Recovery fails and reset the environment. Expected behaviour belongs in the normal flow (for example an IF), never in CleanUp: "don't use CleanUp Scenarios as a cover for vulnerable test design" (Tier 1, [error handling](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_error_handling.htm)).
- RetryLevel: TestStep is generally best (recover, retry the failed step, continue). TestCase reruns the whole TestCase and can fail on preparatory steps (Tier 1, same page; [Recovery Scenario](https://docs.tricentis.com/tosca-2026.1/en-us/content/tbox/recovery_create_scenario.htm)). Scenarios are searched from the closest level upwards (Tier 1).
- A failed TestCase does not reach its Postcondition, so a CleanUp that ends sessions keeps one failure from spreading (Tier 2).
- Do not set verification failures to Recover. A retried Verify can hide a real defect (Tier 2, reason stated).
- Recovery is configured in Settings or per object through TCPs (Tier 1, [Engines 3.0 Recovery](https://docs.tricentis.com/tosca-2026.1/en-us/content/tbox/recovery.htm)).
- Web: reset leftover tabs or sessions at the start of Precondition: CloseBrowser with a wildcard tab title, then OpenUrl. `UseActiveTab=True` reuses the active tab, empty opens a new tab (Tier 1 mechanics, [Close browser](https://docs.tricentis.com/tosca-2026.1/en-us/content/engines_3.0/xbrowser/close_browser.htm), [HTML Modules](https://docs.tricentis.com/tosca-2026.1/en-us/content/standard_subset/engines_3.0/html.htm)). Run on a dedicated clean browser profile; killing all browser processes also hits other work (Tier 2). OpenUrl does not check that the URL is reachable, so follow it with a WaitOn (Tier 1, HTML Modules).

## Configuration, TCPs and secrets
- TCPs exist on the project root, folders, TestCases, ExecutionLists, ExecutionEntries and the ScratchBook. Children inherit them and can override; "Reset to default value" restores the inherited value. (Tier 1, [TCPs](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcp_create_tcp.htm)). Apply a Configuration by dragging it onto an object that allows TCPs (Tier 1, [Configurations](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcp_create_configurations.htm)).
- Keep environment values (hosts, paths, accounts) in TCPs, never in Modules or steps, and link them with `{CP[name]}` (Tier 1 mechanics; Tier 2 placement). Assigning the environment Configuration to the ExecutionList rather than to each TestCase keeps one switch per run (Tier 2).
- TCPs support String, Boolean and Password (Tier 1, [TCPs](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcp_create_tcp.htm)). In TCShell, `settcparam` converting to String removes the value (Tier 1, [TCShell commands](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcshell_commands.htm)). Whether the UI does the same, and how values are stored, is not verified. Key vault secrets are TestStep values of DataType Secret, for example `{SECRET[azure][<KeyVaultURI>][<SecretName>]}`, and one-time passwords `{OTP[...]}`; vault secrets are excluded from logs and results; no official page says the same for Password TCPs or Buffers (Tier 1, [key vault secrets](https://docs.tricentis.com/tosca-2026.1/en-us/content/tbox/key_vault_integration.htm)). Prefer a vault reference over a plaintext secret (vendor); set a Password or Secret value only from a value or reference the user provides.
- TCShell `settcparam` with the password flag shows the password in plain text in the command and script (Tier 1, [TC-Shell commands](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcshell_commands.htm)).

## Execution and reporting
- ExecutionLists: unique, descriptive names, `application | workflow | sub-workflow`. Group by business workflow and drag TestCase folders onto the list so it mirrors the TestCases section (Tier 1, [ExecutionLists](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/execution_executionlists.htm)).
- Unattended runs: Tosca Distributed Execution. Several attended testers: TestMandates (Tier 1, [prepare execution](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/execution_preparation.htm)).
- Error handling per failure type (dialog, exception, verification) can be set to Halt execution, in Settings or per object by TCP (Tier 1, [error handling settings](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/exceptions.htm)). An environment check as the first entry, with all three set to Halt execution on that entry, stops a run early when the system is down (Tier 2). "No such host" from the API Engine arrives as a dialog failure (Tier 2, field, 2026.1.1).
- Before interpreting results:
  - The ActualLog aggregate shows the last run and is overwritten by the next one; each run also adds TestCaseLogs with their own ExecutionSessionID, which stay until the ActualLog is archived (Tier 1, [Work with execution results](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/execution_results.htm), [Archive results](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/execution_results_archive.htm)). "Archive actual ExecutionLog" clears all TestCaseLogs that are not archived, so archive older sessions with "Archive logs by session" first.
  - Read StartTime before interpreting: entries of an earlier run can still be shown (Tier 2, field).
  - Record the ExecutionSessionID of every run (Tier 2; the ID itself is official, same page).
  - Save after a run that serves as evidence: logs of an unsaved run are lost when the workspace reloads (Tier 2, field).
- A TestCase that fails before reaching the business flow (login page, tab not found) did not verify that flow. The cause can be the environment, the automation or the application; check before blaming one; a rerun separates them (Tier 2).

## Requirements and coverage
- Risk weight = 2^Damage class x 2^Frequency class, classes 0 to 10, instead of a manual weight (Tier 1, [requirement properties](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/requirement_properties.htm)).
- Aggregated Weight sums the weights of direct children; parents without it keep their own weight (Tier 1, same page; the checkbox appears only on Requirements with children). Refresh after changes: the ribbon showed Update Values in an earlier 2026.1 build (field), and the docs also name Update Weights and Update Outdated Values (Tier 1, [inner values](https://docs.tricentis.com/tosca-2026.1/en-us/content/testcase_design/inner_values.htm), [Execution State example](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/calculation_example_execution_state.htm)). Check the name in the user's version.
- Requirements without linked TestCases can show 100 in coverage columns: not real coverage (Tier 2, field).
- Coverage counts by WorkState: PLANNED 20 %, IN_WORK 50 %, COMPLETED 100 % (Tier 1, [Execution State example](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/calculation_example_execution_state.htm)). Set WorkState by evidence, never to raise coverage, and not when pre-execution approval is on (official).
- Link the ExecutionList to the RequirementSet so its runs count, then update the Requirement values if AutoCalculateRequirements is off (Tier 1, same page; "so its runs count" is inferred). Result aggregation defaults to First (Tier 1); that Each allows a mixed state is field knowledge, not on the cited page.

## Giving UI instructions
Only for steps no tool in this session can do.
- Confirm menu, ribbon and button names on the user's Tosca version before giving them. Training material from older versions differs (Tier 2).
- Say whether an action is a ribbon tab, a context menu or a pane (Tier 2).
- Identify objects by a distinguishing value (for example "the instance with amount 25000.00"), never by position or list order (Tier 2).
- Give complete literal values to type; never `...` or placeholders inside a value (Tier 2).

## Sources
- Tosca 2026.1 documentation: https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/cover_web.htm (best practices under `content/best_practices/`). Manuals index: https://docs.tricentis.com/all/manuals/tosca_op.htm. TCAPI: https://documentation.tricentis.com/devcorner/2026.1/tcapi/topic1.html.
- When a case is not covered here, look it up in the documentation for the user's Tosca version and cite the page. If no source exists, say so and label the advice `assumption`.
- Read 2026-11-02.
