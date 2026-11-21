# model-testing

Claude Code plugin that works with Tricentis Tosca: it ships the `model-testing` skill (version 2.1.4). Claude does Tosca Commander work itself through the Tosca MCP server, TCShell or TCAPI, choosing the path that fits. Your Tosca rights and Claude Code's permission prompts are the controls; the plugin adds no hooks, MCP servers or settings.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install model-testing@devran`. The catalog becomes installable with the first promoted release; until then nothing is released.

## Use
Start requests with `/model-testing:model-testing`, for example `/model-testing:model-testing help`.

## Contents
- `skills/model-testing/`: the `model-testing` skill, identical to the skill ZIP built from the same commit. It includes material adapted from Tricentis mcp-skills (Apache License 2.0); see `NOTICE.txt` and `skills/model-testing/references/third-party-notice.md`.

Maintenance window (best effort): LTS line skill 2.1.x, 12 months from 2026-11-17; plugin 1.0.5. Patch releases carry fixes only.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). Not affiliated with, endorsed by or sponsored by Tricentis GmbH or Anthropic, PBC. Tricentis and Tosca are trademarks or registered trademarks of Tricentis GmbH; Claude and Claude Code are trademarks of Anthropic, PBC. The names are used only to describe compatibility.
