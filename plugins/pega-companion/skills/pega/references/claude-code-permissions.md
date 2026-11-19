# Optional: Claude Code permission rules for the Pega Infinity Authoring tools

Optional allow rules that reduce permission prompts for the plugin's read tools. They add no limit on what the plugin can do: write, run and data tools keep Claude Code's normal prompt behaviour for the session's permission mode. The user adds them to their own Claude Code settings (`~/.claude/settings.json` or the project's `.claude/settings.json`), or asks the agent to add them; the agent never adds or changes permission rules on its own. Claude Code evaluates deny, then ask, then allow (official, [Claude Code permissions](https://code.claude.com/docs/en/permissions)).

The prefix below is for the plugin install (observed). A Java-only install registers another server name, and an old install another prefix. A rule with the wrong prefix matches nothing, so compare the names with the tools loaded in the session, also after an update (tool-effects.md §After a plugin update).

```json
{
  "permissions": {
    "allow": [
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-application",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__list-available-applications",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__list-casetypes",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__list-application-objects",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__list-rules",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-rule",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-rule-resolve-handle",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__search",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__list-skills",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__search-skills",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-skill",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-case-details",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-case-assignments",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-assignment",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__list-cases",
      "mcp__plugin_infinity-authoring_Infinity_Authoring__get-data-view-metadata"
    ]
  }
}
```

A user who also wants fewer prompts on writes and test runs can allow those tools by exact name too; that is the user's choice. `run-data-page` is left out of the list because some data pages write (tool-effects.md §Generic data pages).
