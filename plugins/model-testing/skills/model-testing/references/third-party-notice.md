# Third-party notice

Parts of [mcp-tools.md](mcp-tools.md), [mcp-workflows.md](mcp-workflows.md), [execution-analysis.md](execution-analysis.md), [data-integrity.md](data-integrity.md), [tcshell.md](tcshell.md) (Remote Control, multi-user), [tcapi.md](tcapi.md) (hosts), and single rules in [best-practices.md](best-practices.md) and [playbooks.md](playbooks.md) marked `vendor` are adapted from:

- **Tricentis mcp-skills**, `Tosca/Commander/MCP/claude/skills/commander-mcp` (version 1.2.1) and `Tosca/Commander/CLI/claude/skills/cli-api-commander` (version 1.1.0)
- Source: https://github.com/Tricentis/mcp-skills, commit `dec0d1a` (2026-10-16), read 2026-11-02
- Copyright 2026 Tricentis
- License: Apache License 2.0; full text in [LICENSE-tricentis-mcp-skills.txt](LICENSE-tricentis-mcp-skills.txt)

Changes made: content shortened and restructured into workflows; field notes from Tosca 2026.1.1/2026.1.2 and source labels added; saving follows the user's request instead of a fixed save-at-the-end default. Tricentis does not endorse this skill.

[setup.md](setup.md) and [versions.md](versions.md) contain facts taken from vendor sources (Tricentis documentation and the mcp-skills repository, such as setup steps, version numbers, tool counts and the default port of the vendor pack); they hold facts only, no copied text.

Upkeep: the copy stays pinned to the commit above. A person reviews upstream changes, updates the adapted files and records the new commit here and in [CHANGELOG.md](../CHANGELOG.md). The copy is never replaced automatically.
