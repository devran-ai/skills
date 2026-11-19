# Claude Code permission rules for the Tosca MCP tools (optional)

Optional allow rules that reduce permission prompts for the Tosca MCP tools. They add no restriction: tools not listed follow the user's permission mode and Claude Code's normal prompt, which suits writes, saves, deletes and runs. The user adds them to their own Claude Code settings (`~/.claude/settings.json` or the project's `.claude/settings.json`); change settings only when the user asks. Claude Code evaluates deny, then ask, then allow (official, [Claude Code permissions](https://code.claude.com/docs/en/permissions)); an existing deny or ask rule of the user or the organisation still wins.

The server name below is `httpcommander`; use the name you registered. Tool names are those of the build in [versions.md](versions.md) (field); after a client patch, compare them with the tools loaded ([setup.md](setup.md) §After a client patch).

Read-only tools:
```json
{
  "permissions": {
    "allow": [
      "mcp__httpcommander__get_workspace_info",
      "mcp__httpcommander__get_current_selection",
      "mcp__httpcommander__get_object_info",
      "mcp__httpcommander__get_attributes",
      "mcp__httpcommander__get_automation_object",
      "mcp__httpcommander__list_assets",
      "mcp__httpcommander__list_available_tasks",
      "mcp__httpcommander__list_test_configuration_parameters",
      "mcp__httpcommander__execute_test_suite_status"
    ]
  }
}
```

Users who want fewer prompts for routine edits too can add `set_attribute`, `execute_drop_task` and `save_workspace`; that is their choice. Allow rules name tools exactly; a wildcard such as `mcp__httpcommander__*` is valid (official) but also allows deletes, check-ins, runs and Data Integrity queries.
