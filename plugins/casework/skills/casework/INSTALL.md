# casework 4.1.3 LTS

This file describes the earlier private installer packages; for this repository's marketplace and release ZIPs see the repository README at https://github.com/devran-ai/skills.

One skill for Pega Infinity design, development and quality: case design and user stories, rule defects and fixes, PegaUnit, Application Tests, DX API tests and result analysis.

## Before you install
Remove `pega-design`, `pega-development` and `pega-quality`, and the earlier `pega` skill (renamed to `casework`), first: a different name does not replace them, and both would answer the same requests.

## Install
Use one route only. Two routes load the skill twice, and the copies drift apart.
- **Claude Code plugin (recommended for live work):** install the `casework` plugin, which carries this same skill. Its package has one-click installers: `install-mac.command` on macOS, `install-windows.cmd` on Windows (or `bash install.sh` in a terminal). Install Pega's own `infinity-authoring` plugin first, then restart Claude. To update, run the installer of the new package again.
- **claude.ai or Claude Desktop chat:** turn on code execution (Settings > Capabilities, "Code execution and file creation"), then upload `casework-v4.1.3-lts.zip` on the skills page (Customize > Skills, then "+", "+ Create skill" and "Upload a skill"). Each person uploads it to their own account. To update, upload the new zip and check that only one skill with this name is listed. Skills in your account also load in Claude Code when you sign in with the same account (not with an API key or a third-party cloud provider), so do not also install the plugin or a local copy.
- **Team or Enterprise:** an owner enables code execution and skills in Organization settings > Plugins & skills (Policy tab); if skill sharing is on, the maintainer can share the skill instead; recipients then get updates automatically.
- **Claude Code, local copy:** macOS or Linux: `unzip casework-v4.1.3-lts.zip -d ~/.claude/skills/` (all projects) or `-d .claude/skills/` (one project). Windows PowerShell: `Expand-Archive casework-v4.1.3-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Each creates the `casework/` folder; then start a new session.
- The Claude API is separate: skills uploaded on claude.ai are not available there.

## Use
Start a request with `/casework` (for example `/casework help`) so that Claude uses the skill; a plain request may not load it. `/casework help` shows what it can do here; `/casework setup` guides the Pega Infinity Authoring plugin setup. Answers are in English with Pega's exact terms; ask explicitly for another language.

## Requirements
Design, advice and analysis of pasted rules, logs or results work anywhere. Live authoring and test runs need Claude Code (or the Code tab in Claude Desktop) with Pega's Infinity Authoring plugin (plugin 0.2.x; latest stable 0.2.2) and a Pega environment you have access to; `/casework setup` does the setup steps it can and tells you the rest (sign-in). Start live work with `/casework`, so this skill loads next to the plugin's own `pega-assistant`. A direct request is the go-ahead for that work; Pega's access controls, its authoring flow and Claude Code's permission prompts still apply. Optional allow rules that reduce prompts for read tools: `references/claude-code-permissions.md`.

## Support and status
- LTS line 4.1.x, supported for 12 months from 2026-11-17. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.
- Verified live: reads with plugin 0.2.x. Writes, PegaUnit runs and instance switching follow Pega's documented authoring flow; run them first in a test environment.
- Before the first write the skill checks which environment the tools reach (`check_effective_config.mjs` and `get-application`); this is evidence, not proof, because the server log is shared between sessions. Every change or test result shows the target in one line.
- This zip holds instructions and three small helper scripts; the host's permissions, Pega's access controls and the user's own access apply. Changes per version: `CHANGELOG.md`. Not affiliated with or endorsed by Pegasystems.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)). The licence covers this skill's own text only. It grants no rights to Pega's plugin, runtime guides or software, which have their own licence.
