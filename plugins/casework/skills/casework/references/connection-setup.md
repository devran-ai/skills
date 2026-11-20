# Plugin setup

Part of the casework skill. Setup is a task the user asks for, or the next step when live work finds no connection; it never starts during research. Do the steps your tools can do (shell commands, config edits, checks); the user signs in, and types slash commands such as `/reload-plugins`, which only the user can run. For other connection methods see connection-other-setup.md.

## Contents
- When setup runs
- First: where is the user?
- Install and update
- Switch to another instance
- If it does not work
- Config file permissions
- How the configuration reaches the server
- Secrets
- First result after setup

## When setup runs
Only when the user asks to set up or check a connection, or when a task that needs a live connection finds none. Conceptual questions, design, and analysis of logs, exports or files the user provides go straight to the task and never start a sign-in. When the connection is ready, continue with the task; when setup was half done, continue from the missing step. Ask for missing non-secret values (base URL, application) in one question; secrets go into the plugin's configuration or the OAuth sign-in, never into the chat.

## First: where is the user?
Infer it from the loaded tools; ask only if it changes the next step.
- claude.ai or Desktop chat: analysis works here. Live work needs Claude Code or the Code tab in Claude Desktop; `claude` commands run there.
- Windows: the user config is `%USERPROFILE%\.infinity-rules-mcp\config.json`.

## Install and update
Official steps, [infinity-ai-plugins](https://github.com/pegasystems/infinity-ai-plugins). Run them with the shell when the session has one.
1. Prerequisites: support floors in versions.md; Node.js 22.14+ and Java 17+; npm and GitHub access for the first start. No Node.js: Pega's README has a Java-only route, with another server name, `PEGA_SKILLS_PATH` set, and `pega-setup` and `pega-assistant` copied by hand. The check script needs Node.js.
2. Install: `claude plugin marketplace add https://github.com/pegasystems/infinity-ai-plugins.git`, then `claude plugin install infinity-authoring@Pega`, then a new session. If `claude` is not found, use the CLI that the Claude desktop app includes, or install it per Anthropic's instructions.
3. Old name `pega-infinity-authoring` in `claude plugin list`: `claude plugin uninstall pega-infinity-authoring@Pega`, then step 2 (Pega's README says to uninstall and reinstall).
4. Update: `claude plugin marketplace update Pega`, `claude plugin update infinity-authoring@Pega`, then `/reload-plugins` or a new session. Which release to install: versions.md.
5. Before the first start, prefetch so the download cannot time out: `npx -y --package=@pega/infinity-authoring-plugin@<version shown by claude plugin list> infinity-authoring-plugin prefetch`.
6. Run the plugin's `pega-setup` skill: base URL (environment root only, no `/prweb`), version folder (`24-2`, `25-1` or `26-1`) matching the system version, optional OAuth client ID. An existing config may hold another environment's values: check them with the script below.
7. Optional permission rules to reduce prompts: claude-code-permissions.md.
8. Run the target check (target-check.md).

## Switch to another instance
The agent edits the configuration. The user runs `/reload-plugins` (a slash command Claude cannot run) and signs in.
1. Find where this session's value comes from (§How the configuration reaches the server): a file named by `INFINITY_RULES_MCP_CONFIG_FILE`, a project-level `.infinity-rules-mcp/config.json` in the session's working folder, the user file `~/.infinity-rules-mcp/config.json`, or the `/plugin` screen. Precedence is per key.
2. Pick the file that makes the change take effect. Vendor fact: the project config wins over the user config, per key, and the `INFINITY_RULES_MCP_CONFIG_FILE` file wins over both.
   - **This project** (the default when the user names no scope): the file named by `INFINITY_RULES_MCP_CONFIG_FILE` if this session sets one, otherwise the project-level `.infinity-rules-mcp/config.json` in the working folder. If it does not exist, create it with only the changed keys; the rest still comes from the user file.
   - **Default for all projects:** the user file. A project file or override file that sets the same key still wins in that folder: say so in one line, and change it too when the user wants the new host there.
3. Set `pega_base_url` to the root URL of the new instance, without `/prweb`; if the new instance runs another Pega version, also set `pega_infinity_version` (`24-2`, `25-1`, `26-1`). Use the skill's script, which creates a missing folder and file, backs up an existing file, keeps every other key, writes atomically, sets mode 600 on macOS and Linux, and prints no value:
   `node "${CLAUDE_SKILL_DIR}/scripts/set_base_url.mjs" --file <config file> --url <root URL> [--version <folder>]`
   It keeps one backup (`<file>.bak`) and prints its file name. If the working folder is a git repository and the file is new, suggest adding `.infinity-rules-mcp/` to `.git/info/exclude` (local only, not committed), so a host name is not committed by accident.
4. Ask the user to run `/reload-plugins` (or start a new session); the running server keeps the old host until then.
5. `CALLBACK_SERVER_START_FAILED` on sign-in: some process holds the OAuth callback port 8888. Identify it before stopping anything: `node "${CLAUDE_SKILL_DIR}/scripts/port_owner.mjs"` (read-only; stops nothing; `--port <n>` for another port). It walks the listener's ancestors:
   - `leftover`: the Pega Infinity Authoring server with no running Claude process above it (an orphan re-parented to PID 1 or launchd counts as none). Stop that one process, then ask the user to run `/reload-plugins`.
   - `active`: the Pega server of a running Claude session. Do not stop it; say that closing that session frees the port, and stop it only when the user wants this session to take over.
   - `other` or `unknown`: not the Pega server, or not readable (also when `lsof` or PowerShell is missing or fails; the script then exits non-zero). Do not stop it; report the process name or the reason.
   - A start time before this session's reload is not evidence on its own. The Windows branch of the script is not tested here.
6. The user signs in in the browser window the first Pega call opens.
7. Verify: `get-application` and the check script with the new URL (target-check.md).

## If it does not work
Check in this order and fix the first failure yourself where you can.
1. Plugin listed, enabled, current (`claude plugin list`).
2. `node --version`, `java -version`.
3. Timeout or "still connecting" on the first start: usually the first download of the server and guides, which can take longer than Claude Code's MCP startup timeout. Run the prefetch (Install step 5), then `/reload-plugins`. Still timing out: set `MCP_TIMEOUT` (for example `120000`) in the `env` section of the Claude settings, when the user asks for that change.
4. "Filename too long" when adding the marketplace on Windows: `git config --system core.longpaths true` (official).
5. Tools missing after a config change: `/reload-plugins`; `pega_infinity_version` must be a supported folder.
6. Connection refused: the base URL is the root, and the host is reachable from this machine.
7. Authentication failed: base URL and client ID; old values in a config file; the plugin's log (`logs/infinity-rules-mcp.log` in `~/.infinity-rules-mcp/`).
8. Config not loading: valid JSON. Check it with a parser that prints only valid or the error position.

## Config file permissions
`pega-setup` may print `permissions: check chmod 600`. It uses the Linux form of `stat`, so on macOS it prints this whatever the permissions are (observed). Check it yourself; these show permissions, not contents:
- macOS: `stat -f '%Lp' <file>`, expected `600`; otherwise `chmod 600 <file>`.
- Linux: `stat -c '%a' <file>`, expected `600`; otherwise `chmod 600 <file>`.
- Windows PowerShell: `icacls <file>`, expected only the user's account, `SYSTEM` and `Administrators`. If `Everyone`, `Users` or `Authenticated Users` appear: `icacls <file> /inheritance:r /grant:r "${env:USERNAME}:F"`, then check again. Not yet tested here.

## How the configuration reaches the server
Observed in the server code of the version in versions.md, and in an instance switch:
- The server reads its configuration once, at start. Editing a file does not change a running server: `/reload-plugins` or a new session does.
- Precedence per key: the file named by `INFINITY_RULES_MCP_CONFIG_FILE`; a project-level `.infinity-rules-mcp/config.json` in the working folder, which wins over the user file; the user file `~/.infinity-rules-mcp/config.json`; then the environment, which is where the `/plugin` screen value arrives. A blank value is skipped; an unreadable file is ignored with a log line.
- At each start the server logs its resolved values to `logs/infinity-rules-mcp.log` in the plugin's home folder. The log is shared: each Claude session can run its own server, so the latest start may be another session's. The log is evidence of what a server on this machine used, not proof of which server this session talks to.

`node "${CLAUDE_SKILL_DIR}/scripts/check_effective_config.mjs" --base-url <url> [--project <dir>]` (project folder, default the current one) compares in one normal form: scheme and host in lower case, default port dropped, trailing slashes dropped. A path, or a longer host that contains the named one, does not match. It prints no value except the guide folder name. Read the result:
- `latest_start_base_url: match` with `latest_server_start: after-last-config-edit`: the newest server start on this machine used the named host. That is good evidence, not proof, for this session's server; it is strongest right after a reload in this session. Continue, and report the target as "named host, per config and latest server start".
- `latest_start_base_url: no-match`: the newest start used another host; it may be another session's server. Reload in this session and check again. If it still differs right after this session's reload, treat the target as another host and make no write; say what you found.
- `latest_server_start: before-last-config-edit`: reload, then check again.
- `base_url: no-match`: a config file differs from the named URL, so the next start would use another host. Fix the file (§Switch to another instance) before the first write.
- `base_url: not-in-file`: the value comes from the `/plugin` screen; rely on the log line.
- `latest_server_start: time-unreadable`: the start time could not be read, so the log values are not usable; rely on `get-application` and the config files.
- `latest_server_start: not-found`: no log to read. Rely on `get-application` and the user's named host; after a reload the first Pega call may ask for sign-in.

The script reads the user file and the log from the same plugin home (`INFINITY_AUTHORING_HOME` when set, else `~/.infinity-rules-mcp`). Without `--base-url` it only reports sources and exits 0 unless a file is invalid. The script sees its own shell's environment. If the server was given another `INFINITY_RULES_MCP_CONFIG_FILE`, read that file's path from the user's settings or ask once.

## Secrets
- Reading config files and logs for diagnosis is allowed. Never print, extract or reuse tokens or client secrets, and never repeat a secret value in answers, files or memory.
- Least-privilege operator and access group per purpose; Pega's access controls and the organisation's policy decide what may be done where.
- Network and TLS problems are fixed, never bypassed.

## First result after setup
Verify with a read that has no side effects (`get-application`) and check that it reached the intended target, not just any target. A working read does not prove write or run rights: state each as `verified`, `not verified` or `denied`. Then one short line and up to three example requests that use only verified capabilities (examples.md). When a check fails, name the cause only if the evidence shows it (sign-in, no rights, wrong target); otherwise say access could not be verified and give one next check.
