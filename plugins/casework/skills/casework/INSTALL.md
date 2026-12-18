# casework 4.2.2 LTS

One skill for Pega Infinity design, development and quality: case design and user stories, rule defects and fixes, PegaUnit, Application Tests, DX API tests and result analysis.

Status: released from https://github.com/devran-ai/skills. The repository can be private: the marketplace and the release downloads then need a GitHub account with access to it. Without access, use a ZIP you got from the maintainer.

## Upgrading from an earlier private distribution
Remove the earlier `pega` skill (renamed to `casework`) and the older `pega-design`, `pega-development` and `pega-quality` skills first: a different name does not replace them, and both would answer the same requests. See https://github.com/devran-ai/skills/blob/main/docs/migration.md for the full steps and the old-to-new name table.

## Install
Use one route only. Two routes load the skill twice, and the copies drift apart.

- **Claude Code, from the marketplace (recommended):**
  1. Add the marketplace once: `claude plugin marketplace add devran-ai/skills`.
  2. Install Pega's own `infinity-authoring` plugin first, following Pega's instructions. `casework` depends on it and does not load without it.
  3. Install the plugin: `claude plugin install casework@devran`.
  4. Run `/reload-plugins` in an open session, or start a new one.
  Update with `claude plugin update casework@devran`. Remove with `claude plugin uninstall casework@devran`.
- **Claude Code, from the plugin ZIP:** download `casework-<plugin version>.zip` and `SHA256SUMS.txt` from the GitHub release and verify the checksum (macOS, Linux: `grep -F " <file>" SHA256SUMS.txt | shasum -a 256 -c -`; Windows PowerShell: `Get-FileHash -Algorithm SHA256 <file>`, then compare the value with `SHA256SUMS.txt`). Extract the ZIP and start Claude Code with `claude --plugin-dir <folder>/casework`. This loads the plugin for one session only and nothing updates it. `infinity-authoring` must be installed or loaded as well. See https://github.com/devran-ai/skills/blob/main/docs/installation.md.
- **claude.ai or Claude Desktop chat** (step 1 follows Anthropic's Help Center article "Use skills in Claude", checked 2026-11-20; steps 2 to 5 are the upload screens observed on claude.ai on 2026-11-21; Anthropic may rename menus):
  1. Turn on code execution: Settings > Capabilities, "Code execution and file creation" (called "Create and edit files" in the updated Settings layout).
  2. Open Plugins, then Your plugins.
  3. Select Add, then Upload plugin.
  4. Upload `casework-v4.2.2-lts.zip` and select Upload. The page confirms "casework is added and ready to use". If the account already has a skill with this name, it asks "Replace existing plugin?": replace only an older version of the same skill.
  Each person uploads it to their own account. To update, upload the new ZIP (or use Upload new version in the skill's menu) and check that only one skill with this name is listed.
- **Team or Enterprise:** an owner enables code execution and skills in Organization settings > Plugins & skills (Policy tab). If skill sharing is on, the maintainer can share the skill instead.
- **Claude Code, local copy of the skill ZIP:** macOS or Linux: `unzip casework-v4.2.2-lts.zip -d ~/.claude/skills/` (all projects) or `-d .claude/skills/` (one project). Windows PowerShell: `Expand-Archive casework-v4.2.2-lts.zip -DestinationPath "$env:USERPROFILE\.claude\skills"`. Each creates the `casework/` folder; then start a new session.
- The Claude API has its own mechanism for skills. It is not covered here and not yet verified for this skill.

## Use
Start a request with `/casework:casework` (plugin) or `/casework` (skill copy), for example `/casework:casework help`, so that Claude uses the skill; a plain request may not load it. `help` shows what it can do here; `setup` guides the Pega Infinity Authoring plugin setup. Answers are in English with Pega's exact terms; ask explicitly for another language.

## Requirements
Design, advice and analysis of pasted rules, logs or results work anywhere. Live authoring and test runs need Claude Code (or the Code tab in Claude Desktop) with Pega's Infinity Authoring plugin (plugin 0.2.x) and a Pega environment you have access to; `setup` does the setup steps it can and tells you the rest (sign-in). Start live work with `/casework:casework` (or `/casework`), so this skill loads next to the plugin's own `pega-assistant`. A direct request is the go-ahead for that work; Pega's access controls, its authoring flow and Claude Code's permission prompts still apply. Optional allow rules that reduce prompts for read tools: `references/claude-code-permissions.md`.

## Support and status
- LTS line 4.2.x, supported for 12 months from 2026-12-09. Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt.
- Verified live on one Pega Infinity 26.1.2 lab with plugin 0.2.4: reads, branch writes, PegaUnit runs and cases. Instance switching, 24.2 and 25.1 are not verified; try them first in a test environment.
- Client work: what the skill reads (rules, cases, logs) goes to the AI service of your session. Use it on a client environment only when the client agreed to that.
- Before the first write the skill checks which environment the tools reach (`check_effective_config.mjs` and `get-application`); this is evidence, not proof, because the server log is shared between sessions. Every change or test result shows the target in one line.
- This skill holds instructions and three small helper scripts; the host's permissions, Pega's access controls and the user's own access apply. Changes per version: `CHANGELOG.md`. Not affiliated with or endorsed by Pegasystems Inc.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`; mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)). The licence covers this skill's own text only. It grants no rights to Pega's plugin, runtime guides or software, which have their own licence.
