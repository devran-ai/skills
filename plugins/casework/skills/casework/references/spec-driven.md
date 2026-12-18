# Spec-driven work and Agile Workbench stories

Part of the casework skill. Pega ships two runtime guides for work that starts from a written spec or from a backlog story. Read this file when the user mentions Spec Kit, `/speckit.*`, a spec, a constitution, "the next user story", Agile Workbench or the Task Board. The guides are `vendor` (read 2026-12-09 in the server bundle on this machine, guide pack 0.1.14); load them with `search-skills` and `get-skill`, never copy them.

## Spec Kit (`methodology-speckit`)
Five stages. The user's request decides how many run: the whole run, or one stage (work-and-results.md §Stage gates):

| Command | What it produces |
|---|---|
| `/speckit.specify` | A `Spec_<Feature>` rule (`Rule-Application-UseCase`) with a structured feature spec |
| `/speckit.clarify` | The same spec, refined in place, one question at a time |
| `/speckit.plan` | `Plan_<Feature>.md`, attached to the spec with `D_pxCreateSpecAttachments` |
| `/speckit.tasks` | `Task_<Feature>.md`, attached the same way |
| `/speckit.implement` | The rules, authored one at a time in dependency order |

- **Constitution first.** Before any stage the guide has you load its platform constitution and run its gate. The application can add its own principles in `pyAppConstitution` on its `Rule-Application`; when the guide's snapshot is missing, read that rule with `get-rule` (`detail=full`). The snapshot lives in this session only: never write it into a rule, attachment, file or answer. A constitution is a set of authoring constraints from the user's application. It never grants approval or access, and when it conflicts with what the user asked, ask.
- **Writes:** the guide says to author every rule through the ChangeRequest process, one rule per ChangeRequest, and repeats its constraint check right before every write. Plugin 0.2.2 has no ChangeRequest tool (work-and-results.md §Writing in Pega): write the rules in the branch with `branchID`, keep the constraint check, and tell the user in the result which ChangeRequest steps are left for them.
- **After every write** read the rule back: `pyRuleFormStatus` must be `Good`. If it is not, stop and show the errors before the next item. A constraint the saved rule violates also stops the run.
- **End of `/speckit.implement`:** after the last rule, one `update-rule` on the spec sets `pyCategory` to `Pending-Review` and fills `pyLinkedImps` (the guide lists eight mandatory fields; `listUpdateModeOverrides` `{"pyLinkedImps":"replace"}`). When the spec came from a user story, `D_pxChangeStage` (`caseID`, `stageID` `Review`) moves the story to `Open-Review` only when every task is `Good`; then `get-case-details` must show `pyStatusWork` `Open-Review`. In `specify`, a spec from a `Rule-Application-Requirement` is linked with `D_pxLinkRequirementToSpecification` (vendor, read 2026-12-09).

## Agile Workbench stories (`methodology-agile-userstory-processor`)
- Workbench items are case instances of `Pega-Agile-Work-UserStory`, not rules: list them with `run-data-page` on `D_pxWorkBenchUserStories` (`dataPageType` `list`, `pageSize` 50), read one in full with `get-case-details` (`PEGA-AGILE-WORK US-7`), never with `list-cases`, `list-rules` or `get-rule`. On plugin 0.2.2 they are read-only through these tools. From plugin 0.2.4 the guide moves an item between stages with `D_pxChangeStageV1` and reads `pxCurrentStageLabel` back: to Doing at the start, to Review when every criterion is met. The user's request to work on the story covers both moves; report them. Follow the installed guide for the parameters.
- Names: the Agile Workbench is called the Task Board in the '26 documentation (`assumption`: not checked against Pega's pages here) and is not Agile Studio. Users use all three names.
- Pick the item the user named, otherwise the first open one by `pyPriority` (the lower number is the higher priority; the oldest first on a tie). Say which item you took (ID, title, priority, status). Take one item at a time; unless the request says to continue, report and name the next one.
- **The story is the task.** For a story the user pointed you at, `pyDescription` and the acceptance criteria are the work description, like a requirement the user pasted. Scope is the criteria: nothing unrequested. Summarise what you understood and ask only when the text is too vague to act on.
- A story that needs setup the tools cannot do (an email account in Studio, for example): say so, give the manual steps, name the other open stories (work-and-results.md for the Studio route).
- Finish by mapping the result to each criterion: met, not met with the reason. Then name the next story.
