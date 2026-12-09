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
1. Find where this session's value comes from (§How the configuration reaches the server): a file named by `INFINITY_RULES_MCP_CONFIG_FILE` (the override), the user file `~/.infinity-rules-mcp/config.json`, or the `/plugin` screen. Precedence is per key.
2. Pick the file that makes the change take effect. The server reads exactly two files: the override named by `INFINITY_RULES_MCP_CONFIG_FILE` (live test of the vendor's server, version 0.7.17, and inspection of the vendor's server code; neither is vendor documentation) and the user file. The override wins per key; keys missing in it fall back to the user file. A project-level `.infinity-rules-mcp/config.json` in the working folder is not read on its own (live test, see §How the configuration reaches the server).
   - **This project** (the default when the user names no scope). Three parts:
     1. Create or edit `<project>/.infinity-rules-mcp/config.json` with the script below. It may hold only the changed keys (`pega_base_url`, and `pega_infinity_version` if it differs): every key missing there falls back to the user file. It may also hold all keys, which makes the project independent of later user-file edits.
     2. Add the env entry to `<project>/.claude/settings.local.json` (community forum post, see §How the configuration reaches the server): `{"env": {"INFINITY_RULES_MCP_CONFIG_FILE": "${CLAUDE_PROJECT_DIR}/.infinity-rules-mcp/config.json"}}`. This changes the user's Claude settings: show the entry, get the user's OK, then write it. Merge it into an existing file (keep every other key, including other `env` entries); never overwrite. If the session already sets the variable to another file, edit that file instead.
     3. The user restarts Claude or runs `/reload-plugins`; then verify with the check script (`project_file_active: yes`).
   - **Default for all projects:** the user file. An active override file that sets the same key still wins in that folder: say so in one line, and change it too when the user wants the new host there.
   - **Warning:** `pega-setup` always writes to the user file, even when an override is active (forum post and the official skill's steps). After running it, the override file still wins for the keys it holds.
3. Set `pega_base_url` to the root URL of the new instance, without `/prweb`; if the new instance runs another Pega version, also set `pega_infinity_version` (`24-2`, `25-1`, `26-1`). Use the skill's script, which creates a missing folder and file, backs up an existing file, keeps every other key, writes atomically, sets mode 600 on macOS and Linux, and prints no value:
   `node "${CLAUDE_SKILL_DIR}/scripts/set_base_url.mjs" --file <config file> --url <root URL> [--version <folder>]`
   It keeps one backup (`<file>.bak`) and prints its file name. When the script writes a project file it also prints the `settings.local.json` entry from part 2; it never edits Claude settings itself. Whenever the working folder is a git repository, with or without a config file there, suggest adding `.infinity-rules-mcp/` to `.git/info/exclude` (local only) or `.gitignore`: a project folder can hold a config file and a host name (under the plugin launcher the server's sign-in session `oauth-session.json` is kept in the plugin home's own `.infinity-rules-mcp/` folder, observed; a project-level copy only occurs when the server is started by hand from that folder) and a host name, and neither belongs in git.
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
- Precedence per key: the file named by `INFINITY_RULES_MCP_CONFIG_FILE`, only when that variable is set for the server; then the user file `~/.infinity-rules-mcp/config.json`; then the environment, which is where the `/plugin` screen value arrives (official pega-setup skill). A blank value is skipped; an unreadable file is ignored with a log line.
- Source of each fact. Vendor documentation: the official `pega-setup` skill (the `/plugin` values arrive as `PEGA_*` variables; file values win over them). Community forum post, not vendor documentation: [Pega AI plugin: connecting to multiple environments](https://forums.pega.com/t/pega-ai-plugin-connecting-to-multiple-environments/13640), which gives the per-project `settings.local.json` entry and says `pega-setup` writes to the user file. Live test (server 0.7.17, isolated, fake hosts) and code inspection (0.7.11, 0.7.17): the server reads only the override file and the user file, the override is added first and wins per key; a project file in the working folder was ignored without the variable and won with it. The claim that Claude Code applies project `env` before it starts plugin MCP servers, and that a restart or `/reload-plugins` is needed after a change, comes from the community forum post; the live test confirmed only the server side (which files the server reads).
- `oauth-session.json`, the server's stored sign-in session (class `OAuthSessionStore`, resolved from the server's working folder), sits at `~/.infinity-rules-mcp/.infinity-rules-mcp/` under the plugin launcher (observed) and in a project's `.infinity-rules-mcp/` only for a Java-only start from that folder. Keep any such folder out of git.
- Other launcher settings (vendor, launcher source and server defaults, plugin 0.2.2): `infinity-authoring-plugin configure --pega-base-url <url> [--infinity-version 24-2|25-1|26-1]` does the job of `set_base_url.mjs` (atomic, keeps other keys, refuses a path in the URL); `INFINITY_JAVA_BIN` names the Java binary; `PEGA_OAUTH_OPEN_BROWSER=false` makes a headless start return the authorize URL; `pega_oauth_redirect_port` defaults to 8888. `set_base_url.mjs --version` takes any `NN-N`, the launcher only the three folders: use one of the three.
- At each start the server logs its resolved values to `logs/infinity-rules-mcp.log` in the plugin's home folder. The log is shared: each Claude session can run its own server, so the latest start may be another session's. The log is evidence of what a server on this machine used, not proof of which server this session talks to.

`node "${CLAUDE_SKILL_DIR}/scripts/check_effective_config.mjs" --base-url <url> [--project <dir>] [--override <file>]` (project folder, default the current one; `--override` stands in for `INFINITY_RULES_MCP_CONFIG_FILE` when this shell lacks it) reports the project file as present or absent and as active only when the override points to it, and compares in one normal form: scheme and host in lower case, default port dropped, trailing slashes dropped. A path, or a longer host that contains the named one, does not match. It prints no value except the guide folder name. Read the result:
- `latest_start_base_url: match` with `latest_server_start: after-last-config-edit`: the newest server start on this machine used the named host. That is good evidence, not proof, for this session's server; it is strongest right after a reload in this session. Continue, and report the target as "named host, per config and latest server start".
- `latest_start_base_url: no-match`: the newest start used another host; it may be another session's server. Reload in this session and check again. If it still differs right after this session's reload, treat the target as another host and make no write; say what you found.
- `latest_server_start: before-last-config-edit`: reload, then check again.
- `base_url: no-match`: a config file differs from the named URL, so the next start would use another host. Fix the file (§Switch to another instance) before the first write.
- `base_url: not-in-file`: the value comes from the `/plugin` screen; rely on the log line.
- `latest_server_start: time-unreadable`: the start time could not be read, so the log values are not usable; rely on `get-application` and the config files.
- `latest_server_start: not-found`: no log to read. Rely on `get-application` and the user's named host; after a reload the first Pega call may ask for sign-in.

The script reads the user file at `~/.infinity-rules-mcp/config.json` and the log from the plugin home (`INFINITY_AUTHORING_HOME` when set, else `~/.infinity-rules-mcp`). `INFINITY_AUTHORING_HOME` moves the log, the guides and the launcher's cache, not the user file: the server and the launcher's own `configure` command (it also sets the base URL and guide folder, keeps other keys) take that file from the OS home (vendor; server class and launcher source, plugin 0.2.2, read 2026-12-09). Without `--base-url` it only reports sources and exits 0 unless a file is invalid. The script sees its own shell's environment. If the server was given `INFINITY_RULES_MCP_CONFIG_FILE` in the Claude settings (`env` in `settings.local.json`), pass that file with `--override`, or read its path from the settings; `project_file_active: no` with a project file present means the server ignores it.

## Secrets
- Reading config files and logs for diagnosis is allowed. Never print, extract or reuse tokens or client secrets, and never repeat a secret value in answers, files or memory.
- Least-privilege operator and access group per purpose; Pega's access controls and the organisation's policy decide what may be done where.
- Network and TLS problems are fixed, never bypassed.

## First result after setup
Verify with a read that has no side effects (`get-application`) and check that it reached the intended target, not just any target. A working read does not prove write or run rights: state each as `verified`, `not verified` or `denied`. Then one short line and up to three example requests that use only verified capabilities (examples.md). When a check fails, name the cause only if the evidence shows it (sign-in, no rights, wrong target); otherwise say access could not be verified and give one next check.
