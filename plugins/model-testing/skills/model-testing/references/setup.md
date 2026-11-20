# Setup: connect Tosca

Do the checks and steps you can do yourself; leave to the user only what needs their hands, rights or secrets (the token value, admin rights, a client restart they must approve). Change MCP or Claude configuration only when the user asks for that setup.

## Contents
- First checks
- Connect
- If it does not work
- Computer use
- After a client patch

## First checks
1. **Is Tosca on this machine?** The MCP address is `localhost`. claude.ai, or a Mac with Tosca on a VM: analysis of pasted material works; live work needs Claude Desktop or Claude Code on the Tosca machine. No other route is tested.
2. **Client (Commander) patch:** read it yourself, for example the file version of `ToscaCommander.exe` in `%COMMANDER_HOME%` with PowerShell (`(Get-Item "$env:COMMANDER_HOME\ToscaCommander.exe").VersionInfo.ProductVersion`; untested), or Help > About with computer use. Below Patch 1 there is no MCP: say so and offer offline analysis, TCShell or TCAPI ([versions.md](versions.md)).

## Connect
Server name per client: Claude Code `httpcommander` (official example), Claude Desktop `commander-mcp` (official example), `tosca-commander` (vendor pack). Claude Code rules name tools `mcp__httpcommander__<tool>`.

1. In Commander: Project > Options > McpServerAddin > Enabled, and a free port 1024-65535 (46248 is the default of the vendor's mcp-skills pack; the official setup page gives no default). On by default from Patch 2. Repeat on every machine (official). With computer use you can set this; otherwise the user does.
2. A Windows system environment variable `MCP_LOCAL_AUTH_TOKEN` holds a random string; clients send `Authorization: Bearer <token>` (official). The user creates it. After setting it, restart Commander and the Claude client, so that they see it.
3. Claude Code (official command; in practice the URL needs `/mcp` at the end, as in the official Desktop example, field). Run it when the user asks you to register the server; the single-quoted JSON suits a shell that keeps it intact, and no form is tested yet per Windows shell:
   `claude mcp add-json httpcommander '{"type":"http","url":"http://localhost:<port>/mcp","headers":{"Authorization":"Bearer ${MCP_LOCAL_AUTH_TOKEN}"}}'`
4. Claude Desktop (official): Developer settings > Edit config, entry `commander-mcp` running `cmd /c npx -y mcp-remote http://localhost:<port>/mcp --header "Authorization: Bearer <token value>"`; needs Node.js. The token then sits in plain text in that config file: tell the user. Restart the client.
5. Commander must stay open with the workspace loaded (official).
6. Verify with one read (`get_workspace_info`) and name the workspace it reached. Optional allow rules that reduce prompts: [claude-code-permissions.md](claude-code-permissions.md).

## If it does not work
Check these yourself in this order; stop at the first failure and fix it or give that one step.
1. Claude runs on the Tosca machine.
2. Commander is open with a workspace loaded (`Get-Process ToscaCommander -ErrorAction SilentlyContinue`).
3. Client Patch 1 or later.
4. Add-in enabled, on a free port (`Test-NetConnection localhost -Port <port>`).
5. Token present: `if ($env:MCP_LOCAL_AUTH_TOKEN) {'set'} else {'missing'}` in PowerShell, which prints no value. Set after Commander started: restart it.
6. The address ends in `/mcp` (field).
Readiness has three separate checks: connector loaded, Tosca MCP service up, the intended workspace reachable with the user's rights. If the evidence shows which one failed, say so; otherwise say that access could not be verified and give the next check.

## Computer use
For GUI-only work: XScan, Remote Control start, a blocking dialog, Commander options, Help > About. Use it only where this session has computer-use tools. Official limits (Anthropic, read 2026-11-09):
- Claude Desktop app: macOS and Windows. Claude Code CLI: macOS only, interactive sessions only (not in `-p` runs), research preview.
- Pro, Max and Ultra plans; not available on Team or Enterprise plans.
- One session holds computer use at a time.
- App tiers apply: browsers view-only, terminals and IDEs click-only, other apps full control.
Without it, MCP, TCShell and TCAPI cover most work; a GUI-only step goes to the user in one line, and you continue with the result. Browser tools and web APIs are separate paths and do not drive Commander.

## After a client patch
When a tool call fails on a missing tool or parameter, or the user asks:
1. List the tools loaded and compare with [mcp-tools.md](mcp-tools.md); report new, removed and renamed tools.
2. Classify each new tool: read-only, writes, persists, runs tests, or touches databases.
3. If the user keeps permission rules ([claude-code-permissions.md](claude-code-permissions.md)), say which new tools they may want to add; change them only when the user asks.
