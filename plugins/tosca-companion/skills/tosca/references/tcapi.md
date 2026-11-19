# TCAPI (Tosca Commander 2026.1)

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

Use for many objects, idempotent writes and typed operations MCP does not offer. TCAPI fails while Commander holds the same workspace (vendor repo; field): switch as in [tcshell.md](tcshell.md) §Switching from Commander.

## Setup (official, [TCAPI](https://documentation.tricentis.com/devcorner/2026.1/tcapi/topic2.html))

- 64-bit .NET console app, target `net10.0-windows`, `<UseWindowsForms>true</UseWindowsForms>` (official; one sentence on the same page still says .NET 8, the 2026.1 upgrade notes say .NET 10).
- Reference `TCAPI.dll` and `TCAPIObjects.dll` from `%COMMANDER_HOME%` (official).
- On Windows ARM64 run with the x64 .NET host (field).
- Licence: not stated on the TCAPI pages (`not checked`); if opening a workspace fails with a licence message, report it as the blocker.

## Program rules

1. **Typed methods, not task names.** `ExecuteTask("<name>")` returned "not applicable" where the typed method worked (field, 2026.1.1).
2. **Target list.** Build the list of objects to change yourself (search, `UniqueId`, `NodePath`, type, fields), from the user's request.
3. **Idempotent.** Write the program so that a second run with the same input changes nothing; no extra run is needed to prove it.
4. **Scope.** Change only the objects and fields on the target list; delete only what the request covers.
5. **Credentials.** No credentials in code: the program reads a password or token at runtime from a prompt the user types into or an environment variable the user set. A Password TCP value comes from the user.
6. **Find and read back in the same program.** Find each target by `UniqueId` (or by search), change it, read it back in the same run and print per object: changed, unchanged, failed.
7. Catch `TCApiException` subclasses. On an error mid-run, objects already changed stay changed in memory: either save what succeeded and report it, or exit without `Save()`; say which, and list per object what persisted.

## Hosts (vendor; official for .NET 10)

- Tosca 2026.1 TCAPI targets .NET 10: PowerShell 7 (`pwsh`) or a `net10.0-windows` console app; the .NET 10 Desktop Runtime must be installed (official system requirements).
- Quick PowerShell path for small read-only jobs (vendor):
  `Add-Type -Path "$env:COMMANDER_HOME\TCAPIObjects.dll"; Add-Type -Path "$env:COMMANDER_HOME\TCAPI.dll"; $api = [Tricentis.TCAPI.TCAPI]::CreateInstance()`
  Open single-user workspaces without a password where allowed; otherwise read it at runtime (rule 5).
- The Tricentis pack (installed from the vendor's source, `github.com/Tricentis/mcp-skills` `Tosca/Commander/CLI`) adds `Get-CommanderAutomationPaths.ps1` (detects version, hosts and whether Remote Control is active) and `Invoke-TcApi.ps1` (runs a `.ps1` or `.csx` against a workspace). The pack's example scripts call `Save()` even after a read-only search: remove that line for read-only jobs.
- Before writing in multi-user mode, check `ChangesAllowed` / `CheckOutState`; check out first (vendor).
- XScan and API Scan Module creation stays in the Commander UI (vendor).

## Entry points (vendor sample; official reference for member names)

```csharp
using var api = TCAPI.CreateInstance();
TCWorkspace ws = api.OpenWorkspace(@"<workspace>.tws", "<user>", "<password>"); // samples use 3 args
TCProject project = ws.GetProject();
List<TCObject> hits = project.Search("=>SUBPARTS:TestCase[Name==\"X\"]");
// ... typed calls ...
ws.Save();  // when the request includes saving; leave it out for read-only jobs
api.CloseWorkspace();
```

Server Repository: `ToscaServerLogin(personalAccessToken)`, with the token read at runtime (rule 5), before `OpenWorkspace(path, null, null)`.

## Main members (official reference; descriptions are empty there)

- **TCWorkspace:** `GetProject`, `GetTCObject(id)`, `Search(start, tql)`, `Save`, `SaveAndUnloadAllObjects`, `CheckInAll(comment)`, `UpdateAll`, `RevertAll`, `CompactWorkspace`.
- **TCObject:**
  - `Search(tql)`, `ExecuteTask(name[, params])`, `IsTaskApplicable(name)`, `ExecuteDropTask`
  - `GetPropertyValue` / `SetPropertyValue(name, value, suppressCopy, visible, readOnly, exportToSubset)`, `GetAttributeValue`, `SetAttibuteValue` (spelled so), `GetAllPropertyNames`
  - `Delete(...)`, `Copy` / `Paste` / `Move` / `Reorder`
  - Properties: `UniqueId`, `NodePath`, `DisplayedName`, `ModifiedAt`, `ModifiedBy`
- **OwnedItem:** `Checkout`, `CheckoutTree`, `Checkin`, `CheckinTree`, `RevokeCheckout`.
- **TCProject:** `CreateComponentFolder`, `Create*Folder`, `ImportSubset`, `ExportSubset`, `ImportXScanModules`.
- **TCFolder:** `CreateFolder`, `CreateTestCase`, `CreateXModule`, `CreateTestSheet`, `CreateExecutionList`, `CreateRequirementSet`, `CreateTestCaseAndTestStepFromModule`, `CreateVirtualFolder`.
- **TCComponentFolder:** `CreateTestCasesFolder`, `CreateModulesFolder`, `CreateTestCaseDesignFolder`, `CreateRequirementsFolder`, `CreateExecutionFolder`, `CreatePropertyDefinition`, `ImportSubset`, `ExportSubset`.
- **TestCase:** `CreateXTestStepFromXModule`, `CreateTestCaseReference`, `CreateTemplateInstance`, `ConvertToTemplate`, `TestCaseWorkState`, `DerivedFrom`.
- **XTestStep:** `CreateXTestStepValue`, `AssignModuleToTestStep`, `Synchronize`.
- **XModule:** `CreateModuleAttribute`, `ReplaceXModuleUsages`, `TestSteps`.
- **TestSheet:** `CreateStep`, `CreateAttributeFromTestSheet`, `CompleteInstancesFromValueRange`, `Merge`.
- **ExecutionList:** `CreateExecutionEntry`, `CreateSynchronizedExecutionEntryFolder`, `Run`, `Synchronize`, `NumberOfTestCasesPassed` / `Failed`.
- **ExecutionEntry:** `Run`, `ActualResult`, `ActualLog`, `TestCase`.
- **Requirement:** `CreateTestCaseLink`, `Weight`, `DamageClass`, `FrequencyClass`.
- **RequirementSet:** `CreateExecutionListLink`, `UpdateValues`, `UpdateOutdatedValues`.
- **TCTasks:** about 300 `const string` task names for `ExecuteTask`.
- **Exceptions:** `TCApiException`, `TCTaskNotApplicableException`, `TCMissingChangeRightsException`, `TCApiReadOnlyModeException`, `TCApiLoginFailedException`, ...

## Field notes (Tosca 2026.1.1; no official page unless linked)

- First instance of an empty TestSheet: `TestSheet.CompleteInstancesAllCombinations()`, then delete the extra combination instances; afterwards `Instances.CreateInstance()` works.
- Instance values: `SetInstanceValue` with the dotted attribute path (`<Parent attribute>.<Child attribute>`).
- A TemplateInstance takes data only from its Template's linked TestSheet; a different DataSourcePath is ignored. Render unit = Template + its one TestSheet.
- TestSheet instances cannot carry custom properties; `SetPropertyValue` works on TestCases without a property definition.
- Deleting an instance leaves its generated TestCase as an orphan: delete link, entry, then the TestCase.
- An ExecutionList needs an ExecutionLists-type folder (`CreateExecutionListsFolder`). Set ExecutionList TCP values with `TestConfigurationHelper.SetTestConfigurationParameterValue`.
- Link the ExecutionList to the RequirementSet; without the link its runs do not count for coverage (inferred from the official [Execution State example](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/calculation_example_execution_state.htm)).
- Typed methods found by reflection on the DLLs: `AssignSchemaDefinition`, `CreateTemplateInstance`, `InstantiateInstance`, `CreateTestCaseLink`, `CreateExecutionEntry`, `CreateSynchronizedExecutionEntryFolder`, `Synchronize`, `SetPropertyValue`, `Delete`, `UpdateValues`.

## Discovery

- Reference: documentation.tricentis.com/devcorner/2026.1/tcapi/topic2.html, A-Z index `webindex.html` (signatures only). Read 2026-11-05.
- Reflection on `TCAPIObjects.dll` (no workspace needed) lists every public type and method: use it when the reference is unclear.
