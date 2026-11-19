# Execution: run, monitor, analyse, fix

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

Adapted from Tricentis mcp-skills `commander-mcp` ([versions.md](versions.md)) (vendor, Apache-2.0). E1 and E3 to E6 read; E2 runs; E7 fixes and reruns. Read logs and results as the question needs, and summarise them.

## Contents
- Log object model
- Cost rules
- Confidence
- E1 Locate the run
- E2 Run and monitor
- E3 Why did the latest run fail
- E4 Incomplete run (aborted, NotExecuted, unknown)
- E5 Compare two runs
- E6 History and flakiness
- E7 Remediate and validate
- Hard gaps

## Log object model (vendor)

| Object | Reached from | Carries |
|---|---|---|
| ExecutionList | path, `list_assets` | `NumberOfTestCasesFailed/Passed/NotExecuted/WithUnknownState` |
| ActualLog (MCP reference name `ActualExecutionLog`) | `references.ActualExecutionLog` of the list (`get_object_info` with children); not a child | The aggregate of the most recent results; overwritten by the next run (official). Each run also adds a TestCaseLog to each ExecutionEntry with its own ExecutionSessionID; earlier TestCaseLogs stay until "Archive actual ExecutionLog" clears them (official, [Work with execution results](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/execution_results.htm)) |
| ExecutionLog (archived) | child of the list | A past run kept as a snapshot by an archive task |
| ExecutionEntry | child of the list (static membership) | `references.testCase`; no reverse lookup from TestCase to runs |
| ExecutionTestCaseLog | child of a log, in execution order | `Result` (Failed, Error, Passed, NotExecuted, unknown; official also lists Skipped and No result), `Recovered`, `StartTime`, `Duration`, `ExecutionSessionID`, `AggregatedDescription` (large) |
| ExecutionXTestStepLog | child of a failing TestCase log | Step `Result`, `AggregatedDescription`, `Detail`/`LogInfo` |

## Cost rules (vendor)
- Aggregates first: one `get_attributes` on the list may end the work (all passed → stop). Its counters show the current state of the list, not necessarily the latest run. Use the measure the question asks for, and name it:
  - **Latest run:** only the TestCaseLogs of the newest ExecutionSessionID; say how many entries it covered (for example 2 of 20).
  - **Current state of the list:** the newest TestCaseLog of each ExecutionEntry, with the ExecutionSessionIDs the results come from.
  Never attribute a failure from an older session to the latest run.
- Walk with `get_object_info`; `get_attributes` max 5 ids per call, drop to 1 if a response truncates.
- Go to step logs only for Failed, Error or NotExecuted results.
- Bisect only when the results are known to have a single pass → NotExecuted boundary; otherwise read them in order.
- Above about 50 failing TestCases (20 in a compare), sample, cluster by message, and say that you sampled.
- Long logs: summarise; a read-only subagent can do this where the host offers one, so the main conversation gets only the summary.

## Confidence
Give each cause a plain word plus the vendor scale: **confirmed** (9-10, near-certain), **strong** (7-8), **plausible** (4-6), **speculative** (0-3), with the evidence in one line (vendor scale).

## E1 Locate the run
Path or name from the user, else `list_assets` `ExecutionList` under the scope; ask only if several match. Even a yes/no status question ("is it green?") reads the StartTime and ExecutionSessionID of the ActualLog along with the counters and names them: the counters can belong to an older run. TQL and the "ExecutionEntries: Failed" tasks do not help over MCP: their results do not return (vendor).

## E2 Run and monitor
1. `get_object_info` → confirm the type.
   - TestCase or TestStep → `testCaseId` + `isValidationRun=true`: the ScratchBook trial run the official page documents.
   - ExecutionList, ExecutionEntryFolder, ExecutionEntry or TestEvent → `executionListId` + `isValidationRun=false` (vendor tool text). Tricentis documents that `execute_test_suite` "currently supports test cases only" (official, use_mcp_server page), so the server can reject an ExecutionList. Commander's own `Run` task through `execute_task` (exact name from `list_available_tasks`, `objectIds` = the list) ran it on 2026.1 Patch 1 (field); not re-checked on Patch 2. So: try `execute_test_suite`; if it rejects the target, start the `Run` task with Commander open (step 3b). TCShell ([tcshell.md](tcshell.md) §Shell) only when Commander is closed or MCP is not available.
2. Unsaved edits are not run: save first if needed (one line that the save covers the whole workspace).
3. Say in one line that the user should not edit the workspace during the run. `execute_test_suite`. `errorMessage` set → not started (pre-validation failed or another run active): report it, do not retry.
3b. Run started with the `Run` task (field, client Patch 1): the `execute_task` call can time out while Commander keeps running, and Commander answers no MCP call until the run ends. A timeout here means "probably running": never start the run again. Wait, then check sparingly (one light read such as `get_workspace_info` every 2 to 5 minutes; an answer means the run has ended), and read the results from the list's ActualLog by ExecutionSessionID (step 5, list run). Tell the user in one line that Commander is busy until then.
4. Poll `execute_test_suite_status` (runs started with `execute_test_suite`) at a growing interval: wait at least `nextPollInSeconds` (the server enforces it, vendor), and roughly 5 s, 10 s, 20 s, then every 30 s. Ask nothing in between, and read logs once, when `isRunning=false`. `jobFound=false` is not a result: read the list's ActualLog. On a long run, report progress now and then and keep waiting unless the user stops it.
5. Result:
   - **ScratchBook run:** per-step results come in the poll `result.logs` (vendor). They do not persist (official), so give them in the answer. The ScratchBook does not support Recovery (official): a Recovery-dependent test behaves differently there.
   - **List run:** durable result from `references.ActualExecutionLog` and the TestCaseLogs with the run's ExecutionSessionID. A TestEvent is only enqueued; its rows are last known logs. A list run checks the list out without checking it in (tool text).
6. Name the ExecutionSessionID. To keep a run as a snapshot, archive it with "Archive logs by session" (one run; other logs stay) and save. "Archive actual ExecutionLog" archives the latest results and clears all TestCaseLogs that are not archived: archive older sessions you need first (official, [Archive results](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/execution_results_archive.htm)).
7. A timeout means unknown, not failed: read the job status or the ActualExecutionLog before acting again; never start a second run while one may be active. One run at a time.
Headless or CI list runs: TCShell ([tcshell.md](tcshell.md)).

## E3 Why did the latest run fail
Aggregates for the latest run (Cost rules, first bullet) → ActualExecutionLog children → `Result` in batches of 5 → failing step logs → step and message. Classify each failure:
- application defect
- test data
- timing or sync
- environment or infrastructure
- locator or Module mismatch (UI; Module maintenance)
- assertion mismatch

Read StartTime first: the ActualLog may still show an earlier run. Group failures that share a step or message. Report `Recovered=True` as "a Recovery Scenario ran" ([official](https://docs.tricentis.com/tosca-2026.1/en-us/content/tbox/recovery.htm)); do not call it self-healing or conclude brittleness from it alone. If a TestCase never reached the business flow (login page, tab not found, host unknown), say that the flow was not verified; the cause can be the environment, the automation or the application itself. Rerun when the request includes it (E2); otherwise mention the rerun that would separate the causes. Report per finding: step, message, cause with confidence, ranked fix, where the fix lands.

## E4 Incomplete run
If `execute_test_suite` returned `errorMessage`, the run never started: report it. Otherwise:
- Aggregates for the latest run (Cost rules, first bullet): both incomplete counters at 0 means it was an ordinary failure, so use E3.
- Keep the execution order. If the NotExecuted results form one tail block, bisect to the boundary; if they are scattered, read the results and StartTimes in order.
- Read the stopping step.

Possible causes:
- manual cancel
- application or agent crash
- a `Condition` that skipped by design
- a TestCase that is not COMPLETED or is disabled
- an unresolved Buffer
- a timeout

How to read the logs:
- A NotExecuted tail is normal after a stop. NotExecuted scattered mid-list usually means Conditions.
- WithUnknownState is neither pass nor fail.
- No step detail: read the step logs and `AggregatedDescription`; with computer use, look at Commander's message window.

## E5 Compare two runs
Both runs must be of the same list. Group the TestCaseLogs by ExecutionSessionID, from the TestCaseLogs under each ExecutionEntry, the ActualLog or an archived log. The ActualLog is overwritten by the next run (official). A run is gone only if it is in none of these; then say so. The vendor's workflow treats a list without an archived log as having one run; the TestCaseLogs often hold more. Headline counters for both logs in one call. Pair TestCase logs by the most stable key available: the ExecutionEntry or `references.testCase`, then the data instance, then the Name. Report ambiguous pairs (same name, several entries or instances) as unmatched instead of forcing a pair. Sort them into:
- newly failing
- newly passing
- still failing
- still passing
- unmatched
- newly recovered

Expand only the newly failing ones. A single test flipping on the same step = flake candidate; a cluster on one step or message = one systemic cause. Only compare durations on the same agent and environment.

## E6 History and flakiness
Use the TestCaseLogs of one list grouped by ExecutionSessionID, plus its archived ExecutionLogs. Per TestCase, note its result sequence, its recurring messages and its Recovered count. Mixed results without a change to the test make it a **flaky candidate**; before calling it flaky, compare the application build, test data, environment and agent of the runs. Sample when there are many logs, and say that you sampled.

## E7 Remediate and validate
Fixes inside the workspace: test data, values, Conditions, TCPs, non-UI Modules; UI Modules by rescan when the user asks ([mcp-tools.md](mcp-tools.md) §Task effects).
1. Use E3 or E4 for the cause.
2. Read the checkout state (`get_attributes` on the unit, or `list_available_tasks`: edit tasks missing = not checked out) and check out if needed ([mcp-workflows.md](mcp-workflows.md) W9).
3. Fix it with a dedicated tool: `set_attribute` for values, W5 drops for new steps, W7 for TCPs. For a template-generated TestCase, change the TestSheet, Template or Instances and reinstantiate ([mcp-workflows.md](mcp-workflows.md) W6). `execute_task` only when no tool exists; `create_test_cases` with the id of an existing TestCase would replace its steps.
4. Save, because a run uses the saved state (vendor).
5. Run `execute_test_suite` `isValidationRun=true` (E2) and read the result.
6. Still failing: fix and rerun while each round makes progress. Stop and report when a round shows no progress, or the next cause lies outside the request (a product defect, the environment).

Rules for fixes:
- A real product defect is reported, not hidden by changing the expected value. You may set the log's `IssueId` if it is writable.
- A changed UI locator is Module maintenance: rescan when the user asks, or report it.

## Hard gaps (vendor; say so)
- MCP has no TQL search.
- There is no reverse lookup from a TestCase to its runs.
- No MCP tool reads the message window, the agent state or screenshots; computer use can show the screen where the session has it.
- No tool archives logs; only the task does.
- There is no defect-linking tool beyond `IssueId`.
