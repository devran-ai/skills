# model-testing 2.1.4 LTS

Tricentis Tosca Commander agent: does authorised Tosca work itself through the Tosca MCP server, TCShell, TCAPI and, where the session has it, computer use: reads and explains workspaces, runs tests and analyses their logs, builds and fixes TestCases, TCPs and ExecutionLists, and saves.

Status: the marketplace and the release assets become available with the first promoted release of https://github.com/devran-ai/skills. Until then, the steps below describe the intended channels. The commands come from Claude Code's documentation and have not been run against this repository yet.

## Upgrading from an earlier private distribution
Remove the earlier `tosca` skill (renamed to `model-testing`) first: a different name does not replace it, and both would answer the same requests. Use one Tosca Commander skill at a time: next to the Tricentis mcp-skills `commander-mcp` skill (GitHub), two sets of instructions for the same tools can disagree. See https://github.com/devran-ai/skills/blob/main/docs/migration.md for the full steps and the old-to-new name table.

## Install
Use one route only. Two routes load the skill twice, and the copies drift apart.

- **Claude Code, from the marketplace (recommended):**
  1. Add the marketplace once: `claude plugin marketplace add devran-ai/skills`.
  2. Install the plugin: `claude plugin install model-testing@devran`.
  3. Run `/reload-plugins` in an open session, or start a new one.
  Update with `claude plugin update model-testing@devran`. Remove with `claude plugin uninstall model-testing@devran`.
- **Claude Code, from the plugin ZIP:** download `model-testing-<plugin version>.zip` and `SHA256SUMS.txt` from the GitHub release and verify the checksum (macOS, Linux: `grep -F " <file>" SHA256SUMS.txt | shasum -a 256 -c -`; Windows PowerShell: `Get-FileHash -Algorithm SHA256 <file>`, then compare the value with `SHA256SUMS.txt`). Extract the ZIP and start Claude Code with `claude --plugin-dir <folder>/model-testing`. This loads the plugin for one session only and nothing updates it. See https://github.com/devran-ai/skills/blob/main/docs/installation.md.
- **claude.ai or Claude Desktop chat** (step 1 follows Anthropic's Help Center article "Use skills in Claude", checked 2026-11-20; steps 2 to 5 are the upload screens observed on claude.ai on 2026-11-21; Anthropic may rename menus):
  1. Turn on code execution: Settings > Capabilities, "Code execution and file creation" (called "Create and edit files" in the updated Settings layout).
  2. Open Plugins, then Your plugins.
  3. Select Add, then Upload plugin.
  4. Upload `model-testing-v2.1.4-lts.zip` and select Upload. The page confirms "model-testing is added and ready to use". If the account already has a skill with this name, it asks "Replace existing plugin?": replace only an older version of the same skill.
  Each person uploads it to their own account. To update, upload the new ZIP (or use Upload new version in the skill's menu) and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner enables code execution and skills in Organization settings > Plugins & skills (Policy tab). If skill sharing is on, the maintainer can share the skill instead.
- **Claude Code, local copy of the skill ZIP:** macOS or Linux: `unzip model-testing-v2.1.4-lts.zip -d ~/.claude/skills/` (all projects) or `-d .claude/skills/` (one project). Windows PowerShell: `Expand-Archive model-testing-v2.1.4-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Each creates the `model-testing/` folder; then start a new session.
- The Claude API has its own mechanism for skills. It is not covered here and not yet verified for this skill.

## Use
Start a request with `/model-testing:model-testing` (plugin) or `/model-testing` (skill copy) so that Claude uses the skill, then ask in plain words ("why did the last run of ExecutionList Nightly fail?", "run TestCase X and fix it"). A plain request may not load the skill. `help` shows what it can do here; `setup` connects the Tosca MCP server. A clear request is the go-ahead for that work, including saving or running when you ask for it; the host's permission prompts still apply. Answers are in English with Tricentis' exact terms; ask explicitly for another language if you want one.

## Requirements
Analysis of pasted logs and errors works anywhere. Live work needs Claude on the Windows machine with the Tosca client (Commander) 2026.1 Patch 1 or later and its MCP add-in; TCShell and TCAPI need Claude Code there. Optional Claude Code allow rules that reduce prompts for read-only Tosca tools: `references/claude-code-permissions.md`. Computer use: Claude Desktop on macOS and Windows, Claude Code CLI on macOS only; Pro, Max and Ultra plans, not Team or Enterprise.

## Support and status
- **Support:** the LTS line 2.1.x, supported for 12 months from 2026-11-17. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.
- **Status:** Verified live on Tosca Commander 2026.1.2: analysis of pasted material and read-only MCP work. Writes, runs, TCShell and TCAPI follow Tricentis' documented interfaces; run them first on a test workspace.
- Live work runs with the user's own Tosca access and rights. This skill holds instructions only; the host's permissions, organisation policy and Tosca's own access controls apply. No claim of complete verification, automatic freshness or proven speed improvement.
- Includes Tricentis mcp-skills material (Apache-2.0); Tricentis does not endorse this skill.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)). The Tricentis material inside is also Apache 2.0; its notice is reproduced in `NOTICE.txt`.
