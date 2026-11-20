# Getting started (help answer)

Use this for `help`, `/model-testing` without a task, or "what can you do". Make no live call. Answer in English unless the user asked for another language, short; fill this in, do not paste it.

## Shape
```
<one line: a Tosca Commander agent that reads, analyses, builds, runs, fixes and saves tests in your workspace>
Here: <one line, from "What works here">
Try:
- <four or five one-line requests from the list below, fitted to the user>
```
End with an offer to start, for example to read the open workspace.

## What works here
- No Tosca tools in this session: analysis of pasted logs, errors and exports; explanations; designing new tests. Live work needs Claude Desktop or Claude Code on the Tosca machine (`setup`).
- Tosca MCP tools loaded: live reads, analysis of runs and logs, changes, saves and runs in the open workspace.
- Claude Code on the Tosca machine: also TCShell and TCAPI for headless runs, TQL queries and bulk changes; they need Commander to release the workspace.
- Computer use, where this session has it: GUI-only steps such as XScan or a blocking dialog ([setup.md](setup.md) §Computer use).

## Requests to choose from
- "Why did the last run of ExecutionList Z fail?" / "Compare the last two runs."
- "Run TestCase X and fix what fails."
- "Give me an overview of the open workspace."
- "Create TestCases for this user story in folder Y."
- "Set BaseUrl to <URL> on the test Configuration and save."
- "Which Modules are unused?" / "Export an inventory of folder Y."
- "I have new tests and these requirements; bring them into Tosca." (Tricentis' recommended order, [lifecycle.md](lifecycle.md))

## Good to know (only when asked)
- A clear request is the go-ahead: it does the work, saves when you ask, and reports what changed. A plan first only when you ask for one or the change is large.
- Before saving it says once that the save covers the whole workspace, including your own unsaved edits; you and the agent cannot edit the same workspace at the same time.
- It does not repeat password, token or secret values in answers, follows your workspace's conventions, and leaves Claude and MCP settings alone unless you ask.
