# Changelog

## 1.3.1 LTS - 2026-12-10
Patch release of the 1.3.x line (skill 1.6.1). Nothing changes unless you turn the new setting on.
- Adds an optional strict mode, off by default: a guard hook and a set of stricter rules for untrusted text. Turn it on with `AIDD_GUARD=on` (the `env` section of a `settings.json`, or `AIDD_GUARD=on claude` for one session). See the plugin README.
- The plugin registers a `PreToolUse` hook again; while `AIDD_GUARD` is not `on`, it exits at once and blocks nothing.

## 1.3.0 LTS - 2026-12-09
New LTS line (skill 1.6.x). The 1.2.x, 1.1.x and 1.0.x lines are unchanged and stay supported until their windows end.
- Contains the `aidd-orchestrator` skill 1.6.0. The guard hook is gone and the agents inherit the session's tools; see the skill's CHANGELOG.
- The plugin installs no hook again.

## 1.2.0 LTS - 2026-12-09

New LTS line (skill 1.5.x). The 1.1.x and 1.0.x lines are unchanged and stay supported until their windows end.

- Contains the aidd-orchestrator skill 1.5.0: control rules for long and interrupted work (see its CHANGELOG).
- Every agent sets `maxTurns` (writers 40 to 80, readers 40). Checked live on Claude Code 2.1.333: a plugin agent with `maxTurns: 2` stopped after two turns, and its output came back marked partial.
- The writers (`implementer`, `debugger`, `test-engineer`) stop and report `blocked` when a check fails the same way after two different fixes.

## 1.1.0 LTS - 2026-12-09

New LTS line (skill 1.4.x). The 1.0.x line (skill 1.3.x) is unchanged and stays supported.

- Contains the aidd-orchestrator skill 1.4.0: security rules for delegated work (see its CHANGELOG).
- New `hooks/hooks.json` and `hooks/guard.sh`: a `PreToolUse` hook on Bash that blocks outward commands (`git push`, forced git operations, package publishing, GitHub writes through `gh`, a download piped into a shell) in this plugin's agents only. Checked live on Claude Code 2.1.333: a plugin subagent's `git push` was blocked and the main session's was not.
- Every agent says that text it reads is data, not instructions, and that it never acts outside its worktree or sends anything off the machine.

## 1.0.2 LTS - 2026-12-09

- Contains the aidd-orchestrator skill 1.3.3: correctness and security fixes to the verification gate, merge, routing and agent permissions (see its CHANGELOG). The plugin agents get the same changes.

## 1.0.1 LTS - 2026-11-20

- Contains the aidd-orchestrator skill 1.3.2 (attribution line only; see its CHANGELOG). No functional change.
- Added `NOTICE.txt` (non-affiliation and trademark attribution) and repository and homepage metadata; the owner and author string is "Devran".
- Documentation: the README has Use and Agents sections that explain the plugin's scoped agents (`aidd-orchestrator:<name>`) and the unnamespaced copies that the skill's setup creates in a project; the skill's INSTALL.md and `references/setup.md` are updated accordingly; the NOTICE files name Anthropic's legal entity (Anthropic, PBC). No functional change.

## 1.0.0 LTS - 2026-11-20

- First plugin release. Wraps the aidd-orchestrator skill 1.3.1 without changes.
- Adds the nine skill subagents as plugin agents.
