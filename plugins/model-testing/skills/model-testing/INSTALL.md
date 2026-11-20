# model-testing 2.1.3 LTS

This file describes the earlier private installer packages; for this repository's marketplace and release ZIPs see the repository README at https://github.com/devran-ai/skills.

Tricentis Tosca Commander agent: does authorised Tosca work itself through the Tosca MCP server, TCShell, TCAPI and, where the session has it, computer use: reads and explains workspaces, runs tests and analyses their logs, builds and fixes TestCases, TCPs and ExecutionLists, and saves.

## Before you install
If the earlier `tosca` skill (renamed to `model-testing`) is installed, remove it first: a different name does not replace it, and both would answer the same requests. Use one Tosca Commander skill at a time: next to the Tricentis mcp-skills `commander-mcp` skill (GitHub), two sets of instructions for the same tools can disagree.

## Install
- **claude.ai or Claude Desktop:** turn on code execution (Settings > Capabilities, "Code execution and file creation"), then upload this zip on the skills page (Customize > Skills, then "+", "+ Create skill" and "Upload a skill"). Each person uploads it to their own account. To update, upload the new zip and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner enables code execution and skills in Organization settings > Plugins & skills (Policy tab); if skill sharing is on, the maintainer can share the skill instead; recipients then get updates automatically.
- **Claude Code:** skills you enable on claude.ai load in Claude Code when you sign in with the same account (Claude Code 2.1.273 or later; not with an API key or a third-party cloud provider). Or install locally: `unzip model-testing-v2.1.3-lts.zip -d ~/.claude/skills/` (all projects) or `-d .claude/skills/` (one project), which creates the `model-testing/` folder; on Windows (PowerShell): `Expand-Archive model-testing-v2.1.3-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Then start a new session. Use one route, not both: two copies drift apart.
- **Claude Code plugin:** In Claude Code you can instead install the model-testing plugin (same skill, one-click installers); use one route only, or the skill loads twice.
- The Claude API is separate: skills uploaded on claude.ai are not available there.

## Use
Start a request with `/model-testing` so that Claude uses the skill, then ask in plain words ("why did the last run of ExecutionList Nightly fail?", "run TestCase X and fix it"). A plain request may not load the skill; start with `/model-testing`. `help` shows what it can do here; `setup` connects the Tosca MCP server. A clear request is the go-ahead for that work, including saving or running when you ask for it; the host's permission prompts still apply. Answers are in English with Tricentis' exact terms; ask explicitly for another language if you want one.

## Requirements
Analysis of pasted logs and errors works anywhere. Live work needs Claude on the Windows machine with the Tosca client (Commander) 2026.1 Patch 1 or later and its MCP add-in; TCShell and TCAPI need Claude Code there. Optional Claude Code allow rules that reduce prompts for read-only Tosca tools: `references/claude-code-permissions.md`. Computer use: Claude Desktop on macOS and Windows, Claude Code CLI on macOS only; Pro, Max and Ultra plans, not Team or Enterprise.

## Support and status
- **Support:** the LTS line 2.1.x, supported for 12 months from 2026-11-17. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.
- **Status:** Verified live on Tosca Commander 2026.1.2: analysis of pasted material and read-only MCP work. Writes, runs, TCShell and TCAPI follow Tricentis' documented interfaces; run them first on a test workspace.
- Live work runs with the user's own Tosca access and rights. This zip holds instructions only; the host's permissions, organisation policy and Tosca's own access controls apply. No claim of complete verification, automatic freshness or proven speed improvement.
- Includes Tricentis mcp-skills material (Apache-2.0); Tricentis does not endorse this skill.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)). The Tricentis material inside is also Apache 2.0; its notice is reproduced in `NOTICE.txt`.
