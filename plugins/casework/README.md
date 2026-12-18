# casework

Claude Code plugin for application work on Pega Platform™ and Pega Infinity™: it ships the `casework` skill (version 4.2.2). Claude designs, builds and tests applications itself through Pega's Infinity Authoring plugin (`infinity-authoring`), which must be installed and configured first. Your Pega access and Claude Code's permission prompts are the controls; the plugin adds no hooks, MCP servers or settings.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install casework@devran`. While the repository is private, this needs a GitHub account with access to it. Install Pega's own `infinity-authoring` plugin first, then restart Claude.

## Use
Start requests with `/casework:casework`, for example `/casework:casework help`.

## Client data
What the skill reads (rules, cases, logs) goes to the AI service of your session. Use it on a client environment only when the client agreed to that.

## Contents
- `skills/casework/`: the `casework` skill, identical to the skill ZIP built from the same commit.

Maintenance window (best effort): LTS line skill 4.2.x, 12 months from 2026-12-09; plugin 1.1.x. Skill 4.1.x keeps its window until 2027-11-17. Patch releases carry fixes only.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). Not affiliated with, endorsed by or sponsored by Pegasystems Inc. or Anthropic, PBC. Pega, Pegasystems, Pega Platform and Pega Infinity are trademarks or registered trademarks of Pegasystems Inc.; Claude and Claude Code are trademarks of Anthropic, PBC. The names are used only to describe compatibility.
