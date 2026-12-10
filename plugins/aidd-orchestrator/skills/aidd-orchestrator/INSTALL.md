# aidd-orchestrator 1.6.1 LTS

Turns one Claude Code session into the orchestrator for one directory. It clarifies each task, writes acceptance criteria, scores difficulty and risk, and takes the cheapest route that can do the work (the session itself, one subagent, parallel subagents, or a side session only when needed), with model and effort chosen before hand-over. Every change is gated on checks it re-runs on a clean, pinned commit; delegated and risk-2 changes also get an independent review, and a merge reaches your default branch only after the merged result passes. It never merges, pushes or deletes without your yes.

Status: the marketplace and the release assets become available with the first promoted release of https://github.com/devran-ai/skills. Until then, the steps below describe the intended channels. The commands come from Claude Code's documentation and have not been run against this repository yet.

## Upgrading from an earlier private distribution
The earlier distribution was a skill only. If you extracted it into `~/.claude/skills/aidd-orchestrator/` or a project's `.claude/skills/`, delete that folder before you install the plugin: two copies drift apart. See https://github.com/devran-ai/skills/blob/main/docs/migration.md for the full steps and the old-to-new name table.

## Requirements
- **Claude Code** (terminal, the Code tab in Claude Desktop, or an IDE). The skill depends on subagents, git worktrees and shell access. It is not designed for claude.ai chat.
- A git repository is strongly recommended. Without git, writer workers run one at a time.
- Claude Code 2.1.292 or later, so the orchestrator can set model and effort per subagent call. On older versions the defaults in the agent files apply.
- Side sessions, when needed, use the host's session tool where one exists (for example the Code tab in Claude Desktop) or `claude --worktree`.

## Install
This is a Claude Code skill, shipped as a Claude Code plugin. There is no skill ZIP and no upload: claude.ai rejects its Claude Code-only settings. Use one route only.

- **Claude Code, from the marketplace (recommended):**
  1. Add the marketplace once: `claude plugin marketplace add devran-ai/skills`.
  2. Install the plugin: `claude plugin install aidd-orchestrator@devran`.
  3. Run `/reload-plugins` in an open session, or start a new one.
  Update with `claude plugin update aidd-orchestrator@devran`. Remove with `claude plugin uninstall aidd-orchestrator@devran`.
- **Claude Code, from the plugin ZIP:** download `aidd-orchestrator-<plugin version>.zip` and `SHA256SUMS.txt` from the GitHub release and verify the checksum (macOS, Linux: `grep -F " <file>" SHA256SUMS.txt | shasum -a 256 -c -`; Windows PowerShell: `Get-FileHash -Algorithm SHA256 <file>`, then compare the value with `SHA256SUMS.txt`). Extract the ZIP and start Claude Code with `claude --plugin-dir <folder>/aidd-orchestrator`. This loads the plugin for one session only and nothing updates it. See https://github.com/devran-ai/skills/blob/main/docs/installation.md.
- **Remove:** `claude plugin uninstall aidd-orchestrator@devran`. Files the skill created in a project (`docs/tasks/`, `.claude/agents/`) stay until you delete them.

The plugin ships the nine agents as `aidd-orchestrator:<name>`. The skill's setup step copies the same agent files into the project's `.claude/agents/` only after you approve it; see `references/setup.md` and the plugin README for which to use when.

The plugin also carries an optional strict mode (a guard hook that blocks `git push`, package publishing and similar commands in its subagents, plus stricter rules for untrusted text). It is off by default. To turn it on, set `AIDD_GUARD` to `on` in the `env` section of a Claude Code `settings.json`, or start a session with `AIDD_GUARD=on claude`; see the plugin README.

## Use
1. In the project directory, run `/aidd-orchestrator:aidd-orchestrator setup`. Approve the items it proposes: git, `CLAUDE.md`, `docs/tasks/LEDGER.md`, `.claude/agents/` and, with a git remote, `worktree.baseRef: "head"` in `.claude/settings.json` (so new worktrees include your local merges).
2. Until you restart, the skill uses the plugin's own agents (`aidd-orchestrator:<name>`); project copies in `.claude/agents/` load after a restart. After a plugin update, setup offers to update project copies that are older than the plugin.
3. Give tasks with `/aidd-orchestrator:aidd-orchestrator <task>`. The ledger keeps state, so a new session picks up where the last one stopped.

The skill only runs when you invoke it (`disable-model-invocation: true`).

## Cost
Multi-agent work uses several times the tokens of a single session, and each side session pays a full session start before any work. The skill keeps this down: small work stays in the session, side sessions are opened only when needed (at most one per task), at most 3 writers run at once, and each worker gets the cheapest model and effort that fit the task. Check `/usage` after the first few tasks.

## Scope
This is a development workflow for one Claude Code session and one repository. It is not an agent runtime, it does not make Claude Code compliant with any regulation, and it does not decide where your data is processed. For data residency, use Claude Code's own Amazon Bedrock or Google Vertex AI settings; for an audit trail of tool calls, Claude Code's OpenTelemetry export. Questions about legal obligations need your own legal review.

## Support
LTS line 1.6.x, supported for 12 months from 2026-12-09 (1.5.x until 2027-12-09, 1.4.x until 2027-12-09, 1.3.x until 2027-11-19). Patch releases carry security and correctness fixes only, each with a CHANGELOG entry; a published version is never rebuilt. Results on your projects depend on your test suite.

## Licence
Apache License 2.0 (`LICENSE.txt`). You may use, change and share this skill. When you share it, changed or not (Apache 2.0, section 4): include a copy of `LICENSE.txt`, mark the files you changed with a prominent notice; keep the copyright, licence and attribution notices; and include the attribution notices of `NOTICE.txt` in readable form (you may add your own). No warranty ([licence text](https://www.apache.org/licenses/LICENSE-2.0)).
