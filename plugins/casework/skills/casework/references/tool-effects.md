# Tool effects: Pega Infinity Authoring MCP

Part of the casework skill. Classified from the 27 tools of the plugin version in versions.md (observed, 2026-11-05). The live tool list is authoritative: classify a tool not listed here from its live description and annotations, and read back and report what it changed. Check a tool's live schema for parameter names; `run-data-page` takes `dataPage`, `dataPageType` and `payload`; `get-skill` takes `name`; `get-rule` takes `key`.

## Effect classes
read · target (changes where later calls go) · write (creates or changes a rule, persisted) · data (creates or changes runtime cases or data; may send email, call integrations, start SLAs) · run (executes tests). Internal: they tell you what to read back and what to report (work-and-results.md); do not print labels in every answer.

## Read (no side effects)
| Tool | Use |
|---|---|
| `get-application` | Current application, branch preferences, built-on stack. First live call |
| `list-available-applications` | Applications and aliases for this operator |
| `list-casetypes` | Case types, class IDs, starting processes |
| `list-application-objects` | Case and data objects with their default list data view |
| `list-rules` | Rules of one rule type (paged). Default scope: `ownership=owned`, `visibility=effective`. Use `ownership=stack` to include built-on applications. An empty result with a warning that it may be incomplete is `unknown` |
| `get-rule` | One rule or data instance by key (`RULE-` or `DATA-`) |
| `get-rule-resolve-handle` | Resolves a search handle to its effective key and returns the rule (`pzInsKey`, optional `detail`), for withdrawn or outdated versions. It does not prove what runs for a given operator or circumstance. Carries no read-only hint; it plainly reads |
| `search` | Rule or data-instance search; `targetSource=Data` also reaches email accounts, authentication profiles and system settings |
| `list-skills` / `search-skills` / `get-skill` | Pega runtime guides (methodology, rule types, library) |
| `get-case-details` / `get-case-assignments` / `get-assignment` / `list-cases` | Case data and assignments; no audit history |
| `get-data-view-metadata` | Fields and paging of a data page |

Read results can hold business data, personal data or configuration (reporting.md). `DATA-` instances such as authentication profiles or system settings can be read when the task needs them (for example a failing Connect-REST); whether their secrets come back is not verified, so never repeat a secret value from them.

## Target and context
`switch-application-context`, `set-application-alias`, `clear-application-alias`: route all later calls elsewhere. Run `get-application` again after them (target-check.md).

## Rule writes in a branch
| Tool | Effect |
|---|---|
| `create-rule` | Creates a rule in branch `branchID`; needs `changeDescription`, which it appends to the branch context |
| `update-rule` | Updates one rule by key; needs `branchID` and `changeDescription`, also appended; if the rule is not in the branch, the call copies it there (vendor). `listUpdateMode=replace` (or a `listUpdateModeOverrides` path) deletes omitted list entries; `{"__delete":true}` deletes a map or PageGroup entry; the default patch mode merges lists by position. Report every list or entry it replaced or deleted |
| `copy-rule` | Save As of a rule into the branch; also appends to the branch context |

## Runtime data writes
`create-case` (starts flows, SLAs, notifications), `perform-action` (submits an assignment action), `trigger-optional-process`. They change real runtime data on the target: tag what the work creates and report side effects (evidence.md).

## Test runs
`run-pegaunits`: runs a branch's PegaUnit tests through `D_pxExecutePegaUnits`; tests may create or clean their own data.

## Generic data pages: `run-data-page`
The effect depends on the data page, never on the tool name.
- Read: `D_pxBranchForAI`, `D_pxBranchContext`, `D_pyWorkHistory`, `D_pxRuleReview`, `D_pxGetRuleTestCases` (linked PegaUnit tests of a rule, required by `methodology-generate-tests`), `D_pxWorkBenchUserStories` (user stories, used by `methodology-agile-userstory-processor`), `D_pxGetRuleInfo`, `D_pzAutoTestCriterias` (`25-1` and `26-1`) (vendor: list fetches in the runtime guides), list data views from `list-application-objects`.
- Target or write: `D_pxCreateBranchAndAddToTopApplication`, `D_pxAddExistingBranchToTopApplication`, `D_pxSetBranchDevelopmentPreferences`, `D_pxUpdateBranchContext` (durable branch notes are writes), `D_pxChangeStage`, `D_pxCreateSpecAttachments`, `D_pxLinkRequirementToSpecification` (`methodology-speckit`).
- Run: `D_pxExecutePegaUnits`, which `run-pegaunits` uses.
- Any other data page: classify it from its metadata (`get-data-view-metadata`) and the guide that names it. Call it when the work needs it; read back what it changed and report it.

## Parameters worth knowing (vendor, tool schemas of plugin 0.2.2, read 2026-12-09)
- `update-rule` on a view, field visible by a When rule (vendor, "When Visibility Pattern" in `rules-rule-ui-view`, the same in the guides of 0.2.2 and 0.2.4): change three parts in one call, each with the plain When rule name: `pyVisibilityOption` of the field in `pyContent`, `visibility` in the field's `config` in `pxViewMetadata`, and the `$whens` list in `pxContextMetadata`. With only `pyContent` changed the field stays visible. The When rule must exist on the view's class. Load the guide for the exact payload and check the read-back.
- `list-rules`: `ruleType` required; `applicationNames` (JSON array); `ownership` owned, stack or all; `visibility` effective, all-versions or `branch-only` (needs `branchID`, read-only; an inactive branch is an error, not an empty list); `pageSize` at most 100. The result has an `outcome` (`SUCCESS`, `EMPTY`, `INVALID_INPUT`, `AUTHORIZATION`, `TIMEOUT`, `BACKEND_FAILURE`, `UNSUPPORTED_CAPABILITY`) and `hasMore`.
- `run-data-page`: `dataPageType` `page` is a GET with query parameters, `list` a POST with a full body; the payload is a JSON string. `get-application`: `appName`, `appVersion`. `get-case-details` and `get-case-assignments` take `pzInsKey`; `create-case` takes `caseTypeID` (the class name).
- `list-cases` is a fallback: prefer `list-application-objects`, then `get-data-view-metadata`, then `run-data-page`.
- Data pages: `D_pxGetRuleTestCases` takes `RecordsUnderTest` (rule name, upper case) and `RecordsUnderTestType` in `dataViewParameters` (flat on `24-2`); `D_pxRuleReview` takes `ruleInsKey`; `D_pyWorkHistory` takes only `CaseInstanceKey` (the case `pzInsKey`) and does not page (`methodology-retrieve-case-work-history`); `D_pxChangeStage` takes `caseID` and `stageID` and changes a case; `D_pxBranchForAI` shows `pyIsLocked`.
- The plugin holds a 28th tool, `tell-me` (knowledge), that the server offers only when the connected system is version 27 or later; 27 tools is right for 26.1 and earlier.

## After a plugin update
Compare the live tool list with this file and report new, removed and renamed tools once. Classify new tools from their live description and annotations. Permission rules are the user's (claude-code-permissions.md).
