# MCP workflows: author, edit, configure, persist

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

Workflows for Commander open with MCP, adapted from Tricentis mcp-skills `commander-mcp` ([versions.md](versions.md)) (vendor, Apache-2.0). Do them yourself, end to end; tool effects are in [mcp-tools.md](mcp-tools.md) §Tool effects. A plan ([plan.md](plan.md)) only when the user asks for one or the work is large or ambiguous.

## Contents
- W1 Inspect the workspace (read)
- W2 Explain a TestCase (read)
- W3 Author an automated TestCase from a description or requirement
- W4 Author a manual TestCase
- W5 Add a step to an existing TestCase
- W6 Change values, ActionModes, Buffers
- W7 Configure TCPs
- W8 Run a context-menu task
- W9 Checkout in multi-user workspaces
- W10 Persist: save, check in, update
- W11 Refresh Distribution (DEX) agents
- W12 Build or extend an ExecutionList
- W13 Link an existing TestCase to a Requirement

## W1 Inspect the workspace (read)
1. `get_workspace_info` → mode.
2. `get_object_info` on `projectRootId` with children; page.
3. `list_assets` per type (TestCase, XModule, ExecutionList, RequirementSet; TestSheet if the server accepts it) under each top folder.
4. Report a folder tree with counts, separating Tricentis standard content (TBox, Html, standard modules, examples) from project content. Note the conventions you see: naming and separators, work-in-progress folders, TCP and Configuration placement, libraries, Recovery setup ([best-practices.md](best-practices.md), first section).

## W2 Explain a TestCase (read)
`get_object_info` with children for the TestCase and its folders of steps, down to TestStep level, then `get_attributes` on the steps and values you need (max 5 ids per call) → summarise purpose, steps, Modules, values, Buffers, Conditions and linked requirements.

## W3 Author an automated TestCase
0. Read the target area's conventions (names, folder pattern, work-in-progress folder, Recovery setup) and follow them ([best-practices.md](best-practices.md), first section).
1. Break the description or requirement into ordered actions and checks.
2. `list_assets` (`XModule`) + `get_object_info` → match Modules and ModuleAttributes to steps; ask only if a match is ambiguous.
3. Steps with no Module are gaps: report them, or scan when the user asks ([mcp-tools.md](mcp-tools.md) §Task effects).
4. `create_test_cases` with `testSteps` and `linkedRequirements`, in the team's work-in-progress folder, without `id` (it persists). Structure: Precondition, Process, Postcondition (official).
5. `set_attribute` per value: `Value`, `ActionMode` (Input, Verify with `Operator`, WaitOn, Buffer), `DataType`, `Condition`. Buffer: source value `ActionMode=Buffer`, consumer `{B[name]}`.
6. Control flow (IF, DO, WHILE): `list_available_tasks` on the TestCase → `execute_task`.
7. Save if steps 5 or 6 changed anything, then validate with `execute_test_suite` `isValidationRun=true` and poll ([execution-analysis.md](execution-analysis.md) E2). Still failing: fix and rerun while each round makes progress ([execution-analysis.md](execution-analysis.md) E7).
8. `save_workspace`, or `check_in_all` when the user wants to publish.

## W4 Author a manual TestCase
1. Parse into name, objective or preconditions, ordered instruction plus expected result; ask only if the source is too loose to split.
2. `create_test_cases` `{name, path}` in a manual folder, no steps (persists).
3. `set_attribute` `Description` on the TestCase.
4. Per step: `list_available_tasks` → `execute_task` "Manual XTestStep" with `objectIds=[testCaseId]` → `set_attribute` step `Name` and `Description`; add an expected-result value. If a name is rejected, `get_attributes` on the step shows the attribute names of this version.
5. `TestCaseWorkState` with `set_attribute` (its task opens a dialog), by evidence only. If it is read-only or pre-execution approval is on, only Tosca changes the state, and an unapproved TestCase blocks its list's run (official): report it.
6. `save_workspace`.

## W5 Add a step to an existing TestCase
If the TestCase is template-generated, add the step to the Template and reinstantiate instead (W6). Otherwise use drops, because `create_test_cases` with an `id` replaces all steps (vendor):
1. `get_object_info` TestCase and Module.
2. `execute_drop_task` target = TestCase, source = Module → new step.
3. `get_object_info` TestCase with children → new step id.
4. `get_attributes` on ModuleAttribute candidates; ask if several match equally.
5. `execute_drop_task` target = step, source = attribute → new value.
6. `set_attribute` `Value` (and `ActionMode`).
7. `save_workspace`.
If a drop fails because the parent is not checked out: W9, then retry.

## W6 Change values, ActionModes, Buffers
If the TestCase sits in a TemplateInstance (generated), change the TestSheet, Template or Instances instead and reinstantiate; hand edits are marked `ChangedManually` (official) and are lost on reinstantiation (Tier 2, [best-practices.md](best-practices.md)).
`get_object_info` with children on the step → `get_attributes` (check the read-only field, `isReadonly` or `is_readonly`) → `set_attribute` per value → one `save_workspace` at the end → read back. If the read-back does not show the new value, say the change is not confirmed, read the state, and find the cause before setting it again. Password or Secret values: only a value or vault reference the user provides ([mcp-tools.md](mcp-tools.md) §Tool effects).

## W7 Configure TCPs
1. `list_test_configuration_parameters` on each target (local list; add `includeInherited` to see what it inherits).
2. Build the full new local list per target: every existing local TCP unchanged plus the change. Password and Secret TCPs go in by name and `valueType` with an empty value, which keeps them (tool text). A change of a Password TCP's value needs the value from the user, or a level where no Password TCP sits (a child folder, the ExecutionList or the TestCase override the inherited value, official).
3. `create_test_configuration_parameters` with the **complete** list for each target (it persists).
4. Read back with `list_test_configuration_parameters` and compare each target's whole local list with step 2. An error, even for one target, does not mean nothing changed: report per target what changed, what did not, and what differs. The vendor text says a Password or Secret TCP that is touched fails that target with no changes; the read-back confirms it.
Alternative with Commander closed: a TCAPI program ([tcapi.md](tcapi.md)) that finds each object by `UniqueId`, checks `NodePath` and type, sets the TCP and reads it back in the same run (field: `TestConfigurationHelper.SetTestConfigurationParameterValue` was seen for ExecutionList TCPs; check it for the object type on the build first). TCShell `settcparam` also works ([tcshell.md](tcshell.md) §Commands).

## W8 Run a context-menu task
`get_object_info` → `list_available_tasks` (`objectIds`) → exact name and parameters → check the task in [mcp-tools.md](mcp-tools.md) §Task effects (not listed: look it up in the official documentation) → `execute_task`; on `missing_param` add the value and call again → `save_workspace` if it changed the workspace. List again after any checkout.

## W9 Checkout in multi-user workspaces (vendor)
- Own attributes of a Module, folder or TestCase → check out that object.
- Create or delete a child → check out the parent.
- Move → check out both parents.
- A sub-object that is not its own unit (for example a reusable step block) → check out the owning library.
Sequence: `list_available_tasks` on the unit → `execute_task` with the exact Checkout name (localised) → `list_available_tasks` on the target again. Missing edit tasks mean the wrong unit is checked out: walk up one parent at a time; at the root, report it. `Checkout Tree` is unreliable through MCP on some folders (field): if it fails, check out the needed units one by one, or use TCAPI `CheckoutTree` with Commander closed.

## W10 Persist
- Once per session, before the first `save_workspace`, `check_in_all` or self-saving tool (create_test_cases, create_test_configuration_parameters, delete_objects), say in one line that it acts on the whole workspace and also saves or checks in the user's own unsaved or checked-out changes (vendor; scope of self-saving tools not documented).
- Single-user: one `save_workspace` at the end of the mutation group. In-memory writes are lost if Commander closes without it.
- Multi-user: `update_all` at the start when the user wants the latest state, after saving local edits; edits; `save_workspace`; `check_in_all` with a comment when the user wants to publish. `check_in_all` errors in single-user mode.
- Rollback is targeted: undo the objects this work touched (set the old value back, or delete what it created). Closing without saving is not a rollback when other unsaved work may exist.
- After a failed step, report three lists: done, persisted (saved or checked in), not done.

## W11 Refresh Distribution (DEX) agents (multi-user only)
`get_workspace_info` (mode must be multi) → `list_assets` `TestConfigurationsRoot` → `list_available_tasks` → `execute_task` with the exact refresh name (English "Refresh Agents"; not "Update configurations from Server") → `get_object_info` children (Agent, AgentLink, TestConfiguration) → `get_attributes` on the TestConfiguration for `NumberOfAgents`. Agents are transient: do not save. Installing agents, RDP and server settings are outside MCP.

## W12 Build or extend an ExecutionList
`list_available_tasks` on the ExecutionLists folder → the creation task ([mcp-tools.md](mcp-tools.md) §Task effects) → `execute_drop_task` with the TestCase folder onto the list → drop the Configuration onto the list → read back the entries (`get_object_info` with children) → `save_workspace`. Not yet tested live on the build in [versions.md](versions.md): the read-back confirms it.

## W13 Link an existing TestCase to a Requirement
`execute_drop_task` with the TestCase onto the Requirement (not yet tested live) → read back the link → `save_workspace`. `create_test_cases` with an `id` is the wrong tool here: it replaces all steps and links.
