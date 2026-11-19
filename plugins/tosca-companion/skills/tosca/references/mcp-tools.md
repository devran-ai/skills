# Tosca MCP Server tools

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

Snapshot and vendor version: [versions.md](versions.md). The authoritative schema is the live `tools/list` answer; these names come from a real capture on the build in [versions.md](versions.md) (field). Where a tool's own description uses another spelling (`is_validation_run`, `test_steps`), use the schema's name; no call has tested the other spelling. `?` = optional. If a call fails because a tool or parameter is missing, compare the tools loaded with these tables ([setup.md](setup.md) §After a client patch).

## Contents
- Limits
- Read-only tools
- Tool effects: write and run tools
- Task effects
- Not on the snapshot build
- Cost, pagination and error recovery

## Limits
- The user and the AI work in the same workspace, but not at the same time; the AI uses the credentials of the user who has the workspace open; check-in and check-out rules apply (official). Say once, before a run or a series of writes, that the user should not edit the workspace meanwhile.
- No MCP tool returns TQL search results; search tasks run but their results never return (vendor). Walk the tree, or use TCShell for TQL with Commander closed.
- `execute_test_suite`: Tricentis documents that it "currently supports test cases only" (official, [use_mcp_server page](https://docs.tricentis.com/tosca-2026.1/en-us/content/mcp/use_mcp_server.htm)), so an ExecutionList can be rejected. The tool text (vendor) also accepts, with `isValidationRun=false` and `executionListId`, an ExecutionList, ExecutionEntryFolder, ExecutionEntry or TestEvent. The fallback through the Commander task `Run` with `execute_task` was observed on 2026.1 Patch 1 (an ExecutionList was rejected with "not yet supported", the `Run` task ran it, and Commander answered no MCP call until the run ended); it is not re-checked on Patch 2. Order: `execute_test_suite`, then the `Run` task, then TCShell when Commander is closed ([execution-analysis.md](execution-analysis.md) E2). A TestEvent is only queued, and a list run checks the list out without checking it in (tool text). One run at a time; a run uses the saved state, so save first (vendor); a long run can block the MCP server (field).
- Client Patch 1: rapid successive MCP calls can freeze Commander; Patch 2 fixed this (official, patch notes). On Patch 1 make calls one after another; from Patch 2 independent reads may run in parallel. On Patch 1 also check import folders and read back after a check-in that timed out.
- Dialog tasks: `execute_task` for `Name`, `Description`, `SynchronizationPolicy`, `OwningGroupName`, `ViewingGroupName`, `Pausable` or `TestCaseWorkState` opens a native dialog that hangs Commander (vendor). Set these attributes with `set_attribute`.
- The AI cannot set user passwords or connection strings (official).

## Read-only tools

| Tool | Parameters | Use |
|---|---|---|
| `get_workspace_info` | none | Name, path, mode single/multi, projectRootId, `currentUserId`, repository type. Once per session, after a reconnect or Commander restart, and when the target is in doubt |
| `get_current_selection` | none | Only when the user refers to "what I selected" |
| `get_object_info` | `identifiers[]` (id or node path), `include_parent_and_children?` (one identifier), `limit?` 200, `offset?` | Cheap: `surrogateId`, type, name, nodePath, parent, children, `references`, `missingValues`; XTestStepValue results also carry `value` (vendor), useful to verify a write. Page with `nextOffset` |
| `list_assets` | `assetType`, `root?`, `limit?`, `offset?` | All objects of one type under a subtree, e.g. `TestCase`, `XModule`, `ExecutionList`, `RequirementSet`, `TestConfigurationsRoot` |
| `get_automation_object` | `identifier` (XModule) | Serialised XModule |
| `get_attributes` | `identifiers[]` (always pass them; an empty array means the UI selection, vendor) | Every attribute with value, read-only flag, type, allowed values (`isReadonly`, `valueType` in the output schema; `is_readonly`, `value_type` in its text; no call has shown which). No field filter, no paging: max 5 ids per call for logs (vendor) |
| `list_test_configuration_parameters` | `identifiers[]`, `includeInherited?` | Local and inherited TCPs. Required before `create_test_configuration_parameters` (tool text). |
| `list_available_tasks` | `objectIds[]` | Context-menu tasks with exact names and parameter schema. List again after a checkout or a change of object type; an empty parameter list is not a safety signal |
| `execute_test_suite_status` | `jobId` | `jobFound`, `isRunning`, `nextPollInSeconds`, `result` with `executionSucceeded`, `message`, `logs`. Polling: [execution-analysis.md](execution-analysis.md) E2. `jobFound=false` is not a failure (vendor) |

## Tool effects: write and run tools

This table is the single source for what each tool does to the workspace. Effect: `memory` = in-memory change, lost without a save; `persists` = saves (single-user) or checks in (multi-user) by itself (vendor); `deletes`; `runs`.

| Tool | Parameters | Effect | Notes |
|---|---|---|---|
| `set_attribute` | `identifier`, `attribute_name`, `value` | memory | Only writable attributes (`is_readonly=false`). Returns the old and the read-back value (`oldValue`, `newValue` in the output schema; `old_value`, `new_value` in its text). For a Password or Secret attribute the stored value is encrypted; plaintext is honoured only if the user provides it, and the tool text suggests a KeyVault reference instead (vendor). Never echo such a value. Lost if Commander closes without save. Use for `Name`, `Description`, `TestCaseWorkState`, `ActionMode`, `Value`, `Condition` |
| `set_object_selection` | `identifier` | UI only | To show the user an object; other calls take explicit ids |
| `execute_task` | `taskName`, `parameters{}?`, `objectIds[]?` (always pass it) | per task (§Task effects) | Exact name from `list_available_tasks`; prefer a dedicated tool when one exists (vendor). A failed task answers `success: false`, not an error. `"status": "missing_param"` → add `paramKey` to `parameters` and call again. For the attributes in §Limits, `set_attribute` is the tool: their tasks open a dialog |
| `execute_drop_task` | `targetId`, `sourceIds[]`, `copy?` (false = move), `taskName?` | memory | Module onto TestCase = new step; attribute onto step = new value. A move needs both parents checked out |
| `create_test_cases` | `test_cases[]` of `{id?, path, name, testSteps?, linkedRequirements?}`, a step being `{moduleId, action, values}`; at most 50 items | persists | Saves or checks in by itself (vendor). With `id`, steps and links are **fully replaced**: to append a step use drops ([mcp-workflows.md](mcp-workflows.md) W5); for a template-generated TestCase change the Template or TestSheet |
| `create_test_configuration_parameters` | `targets[]` of `{id, parameters[]}` | persists | Replaces **all** local TCPs of each target; names omitted are removed. List them first and send the full list (tool text). The tool text says Password and Secret TCPs cannot be modified or removed and that touching them fails that target with no changes; name and `valueType` with an empty value keep one. Untested here: always read back each target ([mcp-workflows.md](mcp-workflows.md) W7) |
| `import_automation_objects` | `automationObjects` (string), `targetFolderId`, `autoMerge?`, `targetModuleId?` | persists (assumption) | Imports into an "Imported ATA TestCases" wrapper |
| `delete_objects` | `object_ids[]` (at most 50), `recursive?`, `force?` | deletes; checks out the object, its parent and (recursive) its subtree, then persists and checks in (vendor) | "There is no undo" (vendor). `force=true` deletes objects still in use: read the blockers first and name them |
| `execute_test_suite` | `testCaseId` + `isValidationRun=true`, or `executionListId` + `isValidationRun=false` (the default) | runs | Returns `{jobId, errorMessage}`; `errorMessage` = not started (pre-validation failed or another run active): report it, do not retry. One run at a time. Needs saved state |
| `save_workspace` | none | persists everything in memory | Saves the whole workspace, including the user's own unsaved edits: say so in one line once per session, before the first save or self-saving call. Single-user: to disk; multi-user: to the local repository, it does not publish (vendor). Once per mutation group |
| `update_all` | none | pulls from repository | Multi-user only; save local edits first (vendor) |
| `check_in_all` | `comment?`, `forceLargeCheckin?` | publishes all checked-out objects | Multi-user only; after save. Long check-ins may time out on the client while Commander keeps working: read the checkout state before repeating. A large check-in returns a warning; `forceLargeCheckin=true` checks in despite that warning (tool text) |

## Task effects

Classify a task before calling it. Known effects (vendor; field):
- Read only: `Search all usages`, `Search all linked TestCases`, `Check Template` (TCShell). Over MCP their results do not return; prefer a tree walk.
- Memory change, save afterwards: `Manual XTestStep`, IF/DO/WHILE creation, `Rename`, `Update Values`, `Synchronize`, `Create TemplateInstance`, `Reinstantiate Instance`, `Create ExecutionList` and the other Create tasks of a folder (field; check the exact name with `list_available_tasks`).
- Moves logs: `Archive logs by session` with "Archive only" (official). Agents only, no save: `Refresh Agents` ([mcp-workflows.md](mcp-workflows.md) W11).
- Locks objects for others (multi-user): `Checkout`, `Checkout Tree`.
- Deleting or replacing: any task with Delete or Replace in its name, and `Archive actual ExecutionLog`: it archives the latest results and clears all TestCaseLogs that are not archived (official). Archive older sessions you need with `Archive logs by session` first.
- Scan and Rescan: when the user asks for a scan or a visible UI change (vendor tool text). The scan itself happens in the XScan UI (official): drive it with computer use where this session has it ([setup.md](setup.md) §Computer use), otherwise the user scans and you continue with the result.
- Dialog tasks (§Limits): set those attributes with `set_attribute` instead.
- Not listed here: look it up in the official documentation. If no page describes it, say so in the result.

## Not on the snapshot build

`create_api_connection`, `create_api_module`, `list_api_connections`, `update_api_module` (listed by vendor, absent on the build in [versions.md](versions.md), field). Without them, missing non-UI modules are a gap to report.

## Cost, pagination and error recovery (vendor)

- Walk structure with `get_object_info`; spend `get_attributes` on shortlisted ids. Read aggregates before enumerating.
- Page every `nextOffset` until none is left. Cache id → name, type, result within one read phase; read again after any write, run, checkout or workspace switch, because the cache is then stale.
- On error: diagnose, then use another path inside the same scope.
  - Object not found → fix the path with `get_object_info`.
  - Task not in list → check out the right owner, list again.
  - Attribute read-only → check out, or pick another attribute.
  - Another run active → wait for it; do not start a second run.
  - MCP call timeout or dropped connection during a run → the run state is unknown, not failed: read the job status or the ActualLog before acting again.
  - Timeout `-32001` right after `execute_task` → a native dialog probably opened. Stop other calls. With computer use, look at the screen and close the dialog; otherwise ask the user to close it. Then continue.
  - DI licence error → stop and say so.
  - Bulk call with an error → some objects may have changed: read back every target and report what changed and what did not.

Sources: docs.tricentis.com/tosca-2026.1/en-us/content/mcp/ (overview, connect_mcp_server, use_mcp_server), client patch notes; github.com/Tricentis/mcp-skills `Tosca/Commander/MCP` (Apache-2.0). Read 2026-11-09.
