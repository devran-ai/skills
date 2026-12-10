#!/bin/sh
# aidd-orchestrator guard (PreToolUse, Bash). OFF by default: it does nothing unless AIDD_GUARD is set to on
# (see references/security.md, "Turning it on"). Turn it on in Claude Code's settings.json under "env",
# or for one session with AIDD_GUARD=on claude.
# When on, it acts only when the call comes from one of this plugin's subagents (agent_type "aidd-orchestrator:<role>").
# The main session, project agents and other plugins' agents always pass. It blocks commands that reach
# outside the machine (side-effect class 3 in references/security.md): git push, forced git operations,
# package publishing, GitHub writes through gh, and piping a download into a shell.
# POSIX sh with grep and sed only, so it runs where Node is not installed. It fails open: if this script
# cannot run, Claude Code lets the call through, so a broken guard never blocks anyone's normal work.

input=$(tr '\n' ' ')

case "${AIDD_GUARD:-}" in
  on|ON|On|1|true|TRUE|True|yes|YES|Yes) ;;
  *) exit 0 ;;
esac

agent=$(printf '%s' "$input" | sed -n -E 's/.*"agent_type"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1/p')
case "$agent" in
  aidd-orchestrator:*) ;;
  *) exit 0 ;;
esac

cmd=$(printf '%s' "$input" | sed -n -E 's/.*"command"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)".*/\1/p')
[ -n "$cmd" ] || exit 0

B='(^|[^[:alnum:]_./-])'   # start of a command word
S='[^;&|]*'                # the rest of one simple command

block() {
  echo "aidd-orchestrator guard: $1 is not allowed in aidd subagents ($agent). It reaches outside this machine (references/security.md, side-effect class 3). Do not retry it another way: report what you need to the orchestrator, which asks the user." >&2
  exit 2
}

m() { printf '%s' "$cmd" | grep -E -q -- "$1"; }

G='git([[:space:]]+(-C|-c)[[:space:]]+[^[:space:]]+|[[:space:]]+--[[:alnum:]-]+(=[^[:space:]]+)?)*'   # git and its global options
m "${B}$G[[:space:]]+push([[:space:];&|)]|\$)" && block "git push"
m "${B}git[[:space:]]$S--force" && block "a forced git operation"
m "${B}(npm|pnpm|bun)[[:space:]]$S(publish|unpublish|deprecate)([[:space:];&|)]|\$)" && block "publishing a package"
m "${B}yarn[[:space:]]$S(publish|npm[[:space:]]+publish)([[:space:];&|)]|\$)" && block "publishing a package"
m "${B}(cargo|poetry|uv|hatch|flit)[[:space:]]$S(publish)([[:space:];&|)]|\$)" && block "publishing a package"
m "${B}(twine[[:space:]]+upload|gem[[:space:]]+push|docker[[:space:]]+push|podman[[:space:]]+push|dotnet[[:space:]]+nuget[[:space:]]+push)" && block "publishing a package or image"
m "${B}gh[[:space:]]+(pr|issue)[[:space:]]+(create|merge|close|reopen|comment|edit|review|lock)" && block "a GitHub write through gh"
m "${B}gh[[:space:]]+(release|secret|variable|workflow[[:space:]]+run|repo[[:space:]]+(create|delete|edit|fork|rename))" && block "a GitHub write through gh"
m "${B}gh[[:space:]]+api$S(-X|--method)[[:space:]=]*(POST|PUT|PATCH|DELETE)" && block "a GitHub write through gh api"
m "${B}(curl|wget)[[:space:]][^;&]*\\|[[:space:]]*(sudo[[:space:]]+)?(sh|bash|zsh|dash)([[:space:];&|)]|\$)" && block "piping a download into a shell"

exit 0
