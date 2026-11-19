# Tosca lifecycle: guide the user step by step

Use this for:
- onboarding new tests, a new application or a new project;
- users who are new to Tosca;
- suggesting the next step when the user asks what comes next, or a phase ends.

## Contents
- The official order
- How to guide
- Phase cards L1-L7
- Next-step map
- Onboarding flow for new tests

## The official order
Tricentis' recommended order for creating automated tests; two phases are optional, so present it as recommended, not fixed (official, [Get to know Tricentis Tosca](https://docs.tricentis.com/tosca-2026.1/en-us/content/first_steps/get_to_know_tosca.htm)):
1. Requirements
2. TestCase-Design (optional)
3. Scan Modules
4. TestCases
5. Configurations (optional)
6. Execute

After execution, Tosca maps the results to the Requirements and shows the test and system status.

## How to guide
- **Start from where the workspace is.** Before proposing a phase, check what already exists for the scope: Requirements, TestSheets, Modules, TestCases, ExecutionLists ([mcp-workflows.md](mcp-workflows.md) W1). Skip phases that are done and say so.
- **Optional phases are a choice, never forced.** Skip TestCase-Design when the team does not use it or has no licence. Skip Configurations when there is one environment.
- **Follow the user's scope.** "Build it end to end" covers all needed phases; "start with the requirements" covers one. At the end of a phase, say what comes next.
- **Explain briefly for beginners.** For users who said they are new, give one sentence on why the phase comes now, with its official link. For experienced users, skip the explanation.
- **Use the path that can do it.** If MCP has no tool or task for an object type, use TCAPI or TCShell with Commander closed, or computer use where the session has it; give UI steps (exact names checked on the user's version) only when no tool can do the step.

## Phase cards

**L1 Requirements** (official: [Create and manage Requirements](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/rqm_introduction.htm))
- **Goal:** what the system must do, weighted by risk.
- **From the user:** stories or specifications and acceptance criteria. Say what is missing; a requirement without an expected result is a question for the business, not a guess.
- **Do:**
  1. Propose a RequirementSet and Requirements with Damage and Frequency classes ([best-practices.md](best-practices.md), Requirements).
  2. Create them with a task from `list_available_tasks`, or by TCAPI.
  3. Keep acceptance criteria where the team keeps them, for example the Description.
- **Done when:** every requirement is testable and has an expected result.

**L2 TestCase-Design** (optional; official: [Work with TestCase-Design](https://docs.tricentis.com/tosca-2026.1/en-us/content/testcase_design/testcase_design_intro.htm))
- **Goal:** the combinations that cover the requirements.
- **Do:**
  1. Propose TestSheets, attributes and instances, including equivalence classes and boundaries.
  2. For combinations, use Linear expansion with a StraightThrough path ([best-practices.md](best-practices.md)).
  3. Build them by TCAPI ([playbooks.md](playbooks.md) P7).
- **Done when:** each requirement maps to instances.

**L3 Modules** (official: [Create and manage Modules](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/modules_section_orange.htm))
- **Goal:** the technical building blocks.
- **Do:**
  1. Search existing Modules first (reuse).
  2. List the screens and controls still missing.
  3. Prepare the scan list (screens, controls, names) following the identification and naming practices ([best-practices.md](best-practices.md), Modules).
  4. Scan: start it through `execute_task` and drive XScan with computer use where the session has it; otherwise the user scans with that list ([mcp-tools.md](mcp-tools.md) §Task effects).
  5. Review the new Modules afterwards.
- **Done when:** every planned step has a Module.

**L4 TestCases** (official: [TestCase structure](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/testcases_structure.htm))
- **Goal:** executable TestCases.
- **Do:**
  1. Build them with Precondition, Process and Postcondition ([mcp-workflows.md](mcp-workflows.md) W3 or W4).
  2. With TestCase-Design, make a Template and a TemplateInstance, then instantiate.
  3. Link each TestCase to its Requirement.
  4. Validate in the ScratchBook ([execution-analysis.md](execution-analysis.md) E2).
- **Done when:** each TestCase runs green in the ScratchBook or fails only on a known defect.

**L5 Configurations** (optional; official: [TCPs](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcp_create_tcp.htm))
- **Goal:** environment values out of the steps.
- **Do:**
  1. Propose TCPs and a Configuration per environment ([mcp-workflows.md](mcp-workflows.md) W7).
  2. Leave secrets to the user or the key vault.
- **Done when:** no host, URL or account is hard-coded in a step.

**L6 Execution** (official: [Test execution overview](https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/execution_overview.htm), [ExecutionLists](https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/execution_executionlists.htm))
- **Goal:** a repeatable run.
- **Do:**
  1. Create an ExecutionList by dragging the TestCase folders onto it, and assign the Configuration.
  2. Set the error handling and Recovery ([best-practices.md](best-practices.md)).
  3. Run it ([execution-analysis.md](execution-analysis.md) E2).
- **Done when:** the run finished and its ExecutionSessionID is known.

**L7 Results and coverage** (official: [Execution State example](https://docs.tricentis.com/tosca-2026.1/en-us/content/requirements/calculation_example_execution_state.htm))
- **Goal:** the status against the requirements.
- **Do:**
  1. Link the ExecutionList to the RequirementSet and update the values.
  2. Analyse the failures ([execution-analysis.md](execution-analysis.md) E3).
  3. Report the coverage by requirement.
- **Done when:** every requirement shows a tested state and each failure has a classified cause.

## Next-step map
Use this when you suggest a next step. Pick the first row that applies and say the step in words. The phases are in §Phase cards; failure analysis, fixes and run comparison are in [execution-analysis.md](execution-analysis.md).

| Just finished | Suggest next |
|---|---|
| Orientation or workspace overview | The user's goal; for new tests, the first missing phase of the onboarding flow |
| Requirements created | TestCase-Design if used, otherwise check Modules |
| TestSheets built | Check Modules for the needed screens |
| Scan list prepared | Scan (computer use or the user); then review the new Modules |
| Modules reviewed | Build TestCases |
| TestCases created | ScratchBook validation |
| ScratchBook green | Configurations if there are several environments, else the ExecutionList |
| ExecutionList run | Analyse the failures and update coverage |
| Failure analysed | Fix and revalidate, or report the product defect |
| Fix validated | Rerun the list, then compare runs |
| Any phase where data was missing | Ask the business for the missing input before going on |

## Onboarding flow for new tests
1. Restate the request. List what the user gave: requirements, criteria, data, screens.
2. Check what already exists (W1, read-only).
3. Show the phase list (Requirements to Results and coverage) for this scope. Mark each phase as done, needed or optional-skipped, with one line why and the official link; this is the roadmap.
4. Do the phases the user's request covers, in order; show a plan first only when the user asks or the scope is large ([plan.md](plan.md)).
5. After each phase, report it and continue with the next one in scope; at the end, suggest the next phase from the map.
