# Official sources

Look these up before answering a detail from memory. Links are for Tosca 2026.1; for another version, replace `tosca-2026.1` (or `devcorner/2026.1`) with the user's version, or start from the manuals index. When this skill and the current documentation disagree, the documentation wins: say so and cite the page. If no source exists, say so.

Tricentis documentation (official):
- Manuals index, all versions: https://docs.tricentis.com/all/manuals/tosca_op.htm
- Full documentation: https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/cover_web.htm
- Getting started and the recommended order: https://docs.tricentis.com/tosca-2026.1/en-us/content/first_steps/get_to_know_tosca.htm
- Release notes: https://docs.tricentis.com/tosca-2026.1/en-us/content/release_notes/key_features.htm
- Tosca client patch notes (Patch 2: TOSCA-59445, freeze on rapid successive MCP calls): https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/patch_notes_testsuite.htm
- Tosca Server patch notes: https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/patch_notes_server.htm
- MCP server: overview https://docs.tricentis.com/tosca-2026.1/en-us/content/mcp/overview.htm, connect https://docs.tricentis.com/tosca-2026.1/en-us/content/mcp/connect_mcp_server.htm, use (limits, `execute_test_suite`) https://docs.tricentis.com/tosca-2026.1/en-us/content/mcp/use_mcp_server.htm
- Check in and check out: https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/checkin_and_checkout.htm
- Clone workspaces: https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/cloning_workspaces.htm
- Changes and deprecations: https://docs.tricentis.com/tosca-2026.1/en-us/content/upgrade/upgrade_changes.htm
- Best practices: https://docs.tricentis.com/tosca-2026.1/en-us/content/best_practices/best_practices_overview.htm
- TCShell: https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/start_tc_shell.htm, https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcshell_commands.htm, https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/script_mode.htm, https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tcshell_syntax.htm
- TQL: https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tql_search.htm, https://docs.tricentis.com/tosca-2026.1/en-us/content/tosca_commander/tql_examples.htm
- TCAPI: https://documentation.tricentis.com/devcorner/2026.1/tcapi/topic1.html (A-Z index: https://documentation.tricentis.com/devcorner/2026.1/tcapi/webindex.html)
- Recovery: https://docs.tricentis.com/tosca-2026.1/en-us/content/tbox/recovery.htm
- Data Integrity Connection Manager: https://docs.tricentis.com/tosca-2026.1/en-us/content/data_integrity/di_cm_connection_bi_general.htm

Tricentis vendor repository (vendor, Apache-2.0):
- Tricentis agent skills: https://github.com/Tricentis/mcp-skills (`Tosca/Commander/MCP`, `Tosca/Commander/CLI`). The tool catalog (`tools-catalog.md`) and the workspace-lock rule come from here, not from the official documentation: "If Commander GUI has the workspace open, headless TCShell and TCAPI fail with workspace locked" (`Tosca/Commander/CLI/.../reference/architecture.md`).

Anthropic (official):
- Computer use in Claude Code: https://code.claude.com/docs/en/computer-use
- Claude Desktop (computer use on macOS and Windows): https://code.claude.com/docs/en/desktop
- Claude Code permissions: https://code.claude.com/docs/en/permissions

Read 2026-11-09.
