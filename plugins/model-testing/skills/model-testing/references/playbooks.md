# Playbooks: AI-driven Tosca development

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

One flow per common request; do it end to end. A plan ([plan.md](plan.md)) only when the user asks or the work is large or ambiguous. Status: `field` = seen in earlier live work on Tosca 2026.1.1/2026.1.2, no official page; not a test of this skill, `vendor` = Tricentis mcp-skills workflow, `untested` = not yet run on 2026.1.2.

## Contents
- Onboard: P0 new tests or application, in Tosca's order
- Understand: P1 workspace, P2 TestCase, P3 what can I do with this object
- Build: P4 requirement to TestCases, P5 manual to automated, P6 add steps, P7 data-driven with TestSheets
- Configure: P8 values and TCPs, P9 requirements and coverage
- Run and analyse: P10 run one TestCase, P11 run an ExecutionList, P12 why it failed, P13 compare or trend, P14 fix and validate
- Maintain: P15 quality scan, P16 refactor safely, P17 inventory and migration, P18 after a client patch, P19 Data Integrity

## Onboard
- **P0 New tests, a new application or a new user** (official order): [lifecycle.md](lifecycle.md) §Onboarding flow for new tests, in the scope the user asks for.

## Understand
- **P1 Get to know a workspace** (MCP, read, field): [mcp-workflows.md](mcp-workflows.md) W1.
- **P2 Explain a TestCase** (MCP, read, vendor): [mcp-workflows.md](mcp-workflows.md) W2.
- **P3 What can I do with this object** (read, field): `list_available_tasks` with its id; without Commander, TCShell `cn "<path>"` then `task`. Mark which tasks write, delete or open dialogs ([mcp-tools.md](mcp-tools.md) §Task effects).

## Build
- **P4 Requirement or story to TestCases** (MCP, untested):
  1. Read the story and its acceptance criteria. If the Requirement does not exist in Tosca, create it (a Create task from `list_available_tasks`, or TCAPI `CreateRequirementSet` and related methods) in the team's structure before linking.
  2. Map every criterion to one or more TestCases, with risk weight ([best-practices.md](best-practices.md)).
  3. Reuse Modules (W3 step 3) and list the gaps.
  4. Design TestCases with names, steps, values and expected results; show them first only when the user asks or the set is large.
  5. Build them with W3 in the team's work-in-progress folder and link to the requirement (`linkedRequirements`).
  6. Validate in the ScratchBook ([execution-analysis.md](execution-analysis.md) E2).
  7. Report the coverage per criterion.
- **P5 Manual to automated** (MCP, vendor): explain the manual TestCase (W2) → W3 with the same steps; keep the manual one until the automated one is green.
- **P6 Add steps to an existing TestCase** (MCP, vendor): W5 (`create_test_cases` with its id would replace all steps).
- **P7 Data-driven with a Template and a TestSheet** (TCAPI, field):
  1. Switch as in [tcshell.md](tcshell.md) §Switching from Commander.
  2. Program: reconcile the instances to exactly the input rows (create, update in place, delete the extras), set values by dotted attribute path, and match ownership by exact row name.
  3. Apply and save, then read back ([tcapi.md](tcapi.md) §Program rules).
  4. Reinstantiate the TemplateInstance and check that no legacy TestCase changed.

## Configure
- **P8 Change values or TCPs** (MCP, untested): W6 or W7.
- **P9 Requirements and coverage** (TCAPI or MCP, official: [Execution State example](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/calculation_example_execution_state.htm)):
  1. Link the ExecutionLists to the RequirementSet (TCAPI `CreateExecutionListLink`) and save.
  2. If AutoCalculateRequirements is off, run `Update Values` (a task; it writes) and save (official).
  3. Report coverage by WorkState.
  4. Set WorkState by evidence only, with `set_attribute`.

## Run and analyse
- **P10 Run one TestCase** (MCP, vendor): [execution-analysis.md](execution-analysis.md) E2 in the ScratchBook.
- **P11 Run an ExecutionList** (MCP first; TCShell fallback):
  - Commander open with MCP: [execution-analysis.md](execution-analysis.md) E2 with `executionListId`; Tricentis documents that `execute_test_suite` "currently supports test cases only" (official, use_mcp_server page); if the server rejects the list, the Commander `Run` task with `execute_task` (observed on 2026.1 Patch 1, not re-checked on Patch 2), monitored as in E2 step 3b.
  - Commander closed, or MCP not available: switch as in [tcshell.md](tcshell.md) §Switching from Commander, then run the list-run script ([tcshell.md](tcshell.md) §Shell) on the real workspace: it prints the list's `NodePath`, runs `task "Run"` and ends with `save`, because batch mode does not save on exit (vendor) and without `save` the run's TestCaseLogs are lost (field). In a multi-user workspace, check whether the ExecutionList must be checked out on this build before the run (not verified); check in when the user wants to publish.
  - Then read the results and report Passed, Failed and not executed, with the ExecutionSessionID.
- **P12 Why did it fail** (MCP, read, vendor): E3, or E4 for incomplete runs.
- **P13 Compare runs or trends** (MCP, read, vendor): E5 or E6. Earlier runs stay as TestCaseLogs grouped by ExecutionSessionID, so a comparison needs no archiving; to keep a run as a snapshot, use `Archive logs by session` and save. `Archive actual ExecutionLog` clears the unarchived TestCaseLogs ([mcp-tools.md](mcp-tools.md) §Task effects), so it is not a routine step.
- **P14 Fix and validate** (MCP, vendor): E7. Product defects are reported, not hidden by changing expected values.

## Maintain
- **P15 Quality scan: unused Modules, unlinked TestCases** (TCShell, read, field):
  1. Switch as in [tcshell.md](tcshell.md) §Switching from Commander.
  2. Write a script, with a positive control for an unfamiliar query ([tcshell.md](tcshell.md) useful queries, official TQL examples, each from its start folder) and no `save`. Prefer `-executionmode` for this read-only scan.
  3. Report candidates, not verdicts.
- **P16 Refactor safely** (MCP or TCAPI, untested):
  1. Search all usages first. Over MCP this is a tree walk; with Commander closed use the TCShell task.
  2. Plan the change. Rename uses `set_attribute Name`. A Module move uses `execute_drop_task` with both parents checked out. To replace usages, use TCAPI `ReplaceXModuleUsages`.
  3. Validate the affected TestCases (E2).
  4. Replace or update a used Module instead of deleting it: deleting breaks every linked TestCase (official).
- **P17 Inventory for migration or audit** (TCAPI or TCShell, read, field):
  1. Write a read-only program that exports the folder tree, TestCases with WorkState and requirement links, Module usage counts, ExecutionLists and their entries, and TCP names and types (Password values not exported).
  2. Write it as CSV.
  3. Compare three counts with Commander before handing it over.
- **P18 After a client patch** (MCP, read, field): [setup.md](setup.md) §After a client patch, then P1.
- **P19 Data Integrity** (MCP, vendor): [data-integrity.md](data-integrity.md).
