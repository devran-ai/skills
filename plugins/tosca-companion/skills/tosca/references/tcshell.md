# TCShell (Tosca Commander 2026.1)

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

## Contents
- Switching from Commander
- Script rules
- Shell: calling PowerShell, list runs and interactive writes
- Start
- Commands
- Useful queries and tasks
- Multi-user, workspace creation, execution mode
- Remote Control (Commander open, last resort)

Use for TQL queries, read-only checks, headless ExecutionList runs and bulk tasks. TC-Shell is meant for administrators (official). Path: `TCShell.exe` in `%COMMANDER_HOME%` (official, [Start TC-Shell](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/start_tc_shell.htm)); check the actual install folder, it is not a `TCShell\` subfolder (field). Command-line parameters are case-sensitive (official).

## Switching from Commander
TCShell and TCAPI fail with "workspace locked" while Commander has the same workspace open (vendor repo; field); a TCAPI host such as `pwsh` or `dotnet`, or another TCShell, also holds the lock (vendor).
1. Read the `.tws` path from `get_workspace_info` while MCP is still connected.
2. Check for unsaved changes: Commander's title bar or its close prompt, with computer use where the session has it. If you cannot tell, count it as "some".
3. None: close Commander gracefully (`(Get-Process ToscaCommander).CloseMainWindow()`, untested; killing the process instead loses unsaved work). Some: ask once whether to save them (`save_workspace` through MCP, then close) or wait for the user.
4. Check that no Tosca process holds the workspace: `Get-Process ToscaCommander,TCShell -ErrorAction SilentlyContinue`.
Switching back: start Commander with the workspace, or ask the user to, and reconnect MCP.

## Script rules

1. Script mode **continues after a failed command or task** (field, 2026.1.1); stop-on-error and exit codes are not documented (official, [script mode](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/script_mode.htm)). A failed navigation leaves the next command acting on the current node, often the project root. So check the output of every run: the exit code, error lines, and the printed `UniqueId` / `NodePath` of the node a command acted on. For writes to many objects, TCAPI ([tcapi.md](tcapi.md) §Program rules) reports per object and suits better.
2. Batch mode does not save on exit (vendor): a write or a list run must end with `save`. Leave `save` out for read-only checks. `deleteOldExecutionLogs`, `disablefileservice` and `migrateFromFileService` change or remove data across the workspace whether or not you save.
3. Tasks that prompt read their answers from the next script lines; answer every prompt explicitly (field: Check Template waits for `c`).
4. For an unfamiliar TQL query, a positive control (a known match) shows that the query works before you report an empty result (field practice).
5. Credentials: do not write a password, PAT, client secret or connection string into a script file. Where TCShell needs one on its command line (`-login`, `-auth`, `-firstadmin`, `-newworkspace`, `settcparam ... + password`), read it at runtime from a prompt the user types into (`Read-Host -AsSecureString`) or an environment variable the user set; a command-line value is visible in the process list while TCShell runs.
6. Paths with spaces in double quotes; backslashes doubled or use `/` (official).
7. The workspace database hash changes in every TCShell session, even a no-op: it is no evidence of writes. Use ModifiedAt of the objects (field).
8. Copy a multi-user workspace only with `TCWorkspaceCloneUtil`: each has a unique ID, and a manual copy breaks workspaces (official, [Clone workspaces](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/cloning_workspaces.htm)).

## Shell: calling PowerShell, list runs and interactive writes

From bash (Claude Code on Windows), pass one PowerShell script file instead of a long inline command, so quotes and `$` survive:
`powershell -NoProfile -File "C:\work\run-job.ps1"`. If the machine's execution policy blocks the script, report that to the user.

Read-only run or list run (script mode):
```powershell
$tc  = "$env:COMMANDER_HOME\TCShell.exe"
$ws  = "C:\path\to\<workspace>.tws"
$out = & $tc -workspace $ws "C:\work\job.tcs" 2>&1 | ForEach-Object { "$_" }   # error records become text
$code = $LASTEXITCODE   # a non-zero exit code is a failure (vendor)
# `get` prints "AttributeName: value"; errors read "script (Line N): Error: ..." (vendor; confirm on the build)
$errors = $out | Select-String -Pattern 'error|not found|exception|unknown'
$out; "Exit code: $code"; if ($errors) { "Error lines:"; $errors }   # TCShell continues after errors: report them
```
A list run: `job.tcs` holds `JumpToNode "<list path>"`, `get UniqueId`, `get NodePath`, `task "Run"`, `save`. Check in the printout which list ran, then read the list's logs ([execution-analysis.md](execution-analysis.md) E2).

Interactive write (untested): start `TCShell.exe -workspace $ws` with redirected standard input and output (`System.Diagnostics.Process`) and send one command at a time, reading each answer before the next: `JumpToNode "<path>"`, `get UniqueId`, `get NodePath`, the change, a `get` of the changed attribute, then `save` and `exit`. A navigation error shows before the change is sent.

## Start (official)

Script: `TCShell.exe -workspace "<workspace>.tws" -login "<user>" "<password>" "<script>.tcs"` (closes the workspace and exits when done). No script = interactive mode. Single-user workspaces often open without a login prompt (field).

| Parameter | Purpose |
|---|---|
| `-help` | List parameters |
| `-workspace <file.tws>` | Workspace to open |
| `-login <user> <password>` | Login; omitted = asked when needed |
| `-auth <PAT>` or `<clientId>:<secret>` | Tricentis Server Repository workspaces; secret read at runtime (script rule 5) |
| `-executionmode` | Read-only mode, only operations needed for execution |
| `-record <file>` | Record interactive input as a script |
| `-loglevel <n>` | 1 errors, 2 warnings, 3 info, 4 status (default), 12 all |
| `-healthCheck` | Workspace health check; not during other repository actions (official) |
| `-codepage <n>` or `-codepage ?` | Code page for interactive mode; `?` lists them |
| `-newworkspace ...` (its connection string can hold a password, script rule 5), `-subset ...`, `-revision`, `-slimWS`, `-firstadmin`, `-restoredbbackup`, `-waitforcompacting`, `-snapshotName` | Workspace creation and admin |

## Commands (official)

Navigation:
- `JumpToProject`
- `JumpToNode <NodePath>`
- `JumpTo <TQL>` (single result)
- `cn <NodePath>` / `ChangeNode` (relative allowed, `cn ..` = parent)
- `Search <TQL> <resultNum>` (result number required; `0` keeps the current object)

Object:
- `print` (all info on the current object)
- `get <attribute>`
- `set <attribute> = <value>`
- `setproperty <name> = <value>`
- `settcparam <name> = <value>` creates or changes a TCP on the current object, data type String by default; `+ password` or `+ boolean` sets another type, and passwords are then in plain text in the command and the script (official). Converting an existing Password TCP to String takes two runs of `settcparam <name> + string =`: the first switches the type and clears the value, the second sets the new, now plain-text value (official, [TC-Shell commands](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcshell_commands.htm)). Read the TCP's data type first (`print` or `get`); the new value comes from the user (script rule 5).

Marking and drop:
- `Mark`, `ClearMarked`, `DropMarked`, `DropMarkedWithCtrl` (drag-and-drop of marked objects onto the current one)
- `Modify Name`, `Modify Description`

Tasks:
- `task` (numbered list of tasks on the current object, same names as the context menu)
- `task <number|name>`

Flow:
- `Call <script>`
- `For <TQL> CallOnEach <script>`
- `For <TQL> MarkAll`
- `For <TQL> TaskOnEach <task>`
- `For <TQL> TaskOnAll <task>`

Workspace:
- `save`, `saveAndUnloadAll`, `checkinall`, `updateall`, `compactworkspace`, `exit`
- `createdbbackup`, `backupFolder`, `deleteOldExecutionLogs`, `disablefileservice`, `migrateFromFileService`

Options and admin:
- `help` / `?`, `getAllOptions`, `getOption`, `setOption`, `saveOptions`, `getSnapshots`, `adminModusOn` / `adminModusOff`

Syntax: commands are not case-sensitive, their parameters are; `//` comments; line breaks are formatting only (official).

Not documented officially: `sync`, `cd` (Synchronize is a task), exit codes, stop-on-error.

## Useful queries and tasks

Official TQL examples; each has its own start folder (Modules folder, TestCases folder or project root) ([Example TQL solutions](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tql_examples.htm), [TQL step by step](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tql_step_by_step.htm)):
- Modules not used by any TestStep: `=>SUBPARTS:Module[COUNT("TestSteps")==0]`, or `=>COMPLEMENT(=>SUBPARTS:Module,=>RETURN SUBPARTS:Module->TestSteps)`.
- TestCases not in any ExecutionList (official): `=>COMPLEMENT(=>SUBPARTS:TestCase, =>RETURN SUBPARTS:TestCase->ExecutionEntries)`. The variant `=>SUBPARTS:TestCase[COUNT("ExecutionEntries")==0]` follows the official Module pattern (field; confirm with a known case).
- TestCases without a requirement link (official, needs the Requirements Management AddIn): `=>COMPLEMENT(=>SUBPARTS:TestCase, =>SUBPARTS:RequirementTestCaseLink->TestedBy)`.
- TestCases that use a Module: `=>SUBPARTS:Module[Name=="<Module name>"] =>AllReferences=>SUPERPART:TestCase`.
- Search by property: `=>SUBPARTS:TestCase[Property=i="value"]` (`=i=` is case-insensitive).
- In TCShell, `Search <TQL> <resultNum>` needs the result number (official); escape inner quotes.

Field notes (Tosca 2026.1.1):
- Logs of a past run: `->ExecutionLogs->TestCaseLogs[StartTime=~"<date> <hour>"]`.
- Headless run: go to the ExecutionList, `get NodePath`, `task "Run"`, `save` (batch mode does not save on exit; without `save` the run's logs are lost). Then read the logs ([execution-analysis.md](execution-analysis.md)).
- Read-only tasks: `Check Template` (answer `c`), `Search all usages`, `Search all linked TestCases`. Writing tasks: `Synchronize`, `Update Values`.
- `Create TestCase` needs a TestCases folder, not a ComponentFolder.

## Multi-user, workspace creation, execution mode

- Multi-user: check out before writing (`task "Checkout"`, or `checkouttree` / `task "Checkout Tree"`, vendor; the official page documents Checkout Tree as a ribbon action), then `save` and `checkinall` when the user wants to publish.
- `-executionmode` opens read-only with only execution operations (official). Use it for read-only checks. Whether `save` works there is not documented, and a list run needs `save` for its logs: run lists without it until that is tested.
- New workspaces: `-newworkspace`, `-subset`, `-firstadmin <user> <password>` (multi-user; password at least 12 characters, official); the password per script rule 5.
- "Workspace locked by another process" (`UnableToLockRepositoryException`) = Commander or another TCShell/TCAPI has it open (vendor; field).

## Remote Control (Commander open, last resort)

Use when the user wants automation on the open GUI ("what I am looking at") and accepts that the UI navigates by itself (vendor: do not default to it). Prefer MCP when it is connected; prefer headless when Commander can be closed.

1. Right-click the **project root** > **Start Remote Control** (a sub-folder can hang, vendor): with computer use where the session has it, otherwise the user does.
2. Check the pipe: `[System.IO.Directory]::GetFiles('\\.\pipe\') -contains '\\.\pipe\TOSCARemoteChannel\TOSCARemoteControl'`.
3. Client: the Tricentis pack's `lib/TcShellRemoteControl.ps1` (`Connect-TcShellRemoteControl`, `Invoke-TcShellRemoteCommand -Command 'print Name'`, `Close-TcShellRemoteControl`), installed from the vendor's source, `github.com/Tricentis/mcp-skills` `Tosca/Commander/CLI`. Without the pack, do not hand-build the IPC client.
4. Commands are normal TCShell commands (`JumpToNode`, `task`, `set`, `save`); every navigation moves the GUI.
5. Restore the UI with the non-blocking return; the blocking one opens a modal dialog (vendor).

