# Security policy

This policy covers the Devran skills repository (https://github.com/devran-ai/skills): the seven plugins under `plugins/`, the marketplace catalog, the build and check scripts under `scripts/`, and the CI configuration under `.github/`.

## Supported versions

Each release line below has a 12-month maintenance window from its start date. The window is best effort and covers security and correctness fixes; it is not a contractual support commitment (see [README.md](README.md#versioning-and-long-term-support)).

| Plugin | Supported release line | Window starts |
|---|---|---|
| `casework` | skill 4.1.x | 2026-11-17 |
| `model-testing` | skill 2.1.x | 2026-11-17 |
| `wiki-pages` | skill 1.2.x | 2026-11-17 |
| `test-port` | plugin 1.0.x | 2026-11-17 |
| `author-voice` | skill 2.0.x | 2026-11-18 |
| `aidd-orchestrator` | skill 1.3.x | 2026-11-19 |

Fixes are released as new versions. A published version is never rebuilt and a tag under a published release is never moved.

## Report a vulnerability

Use GitHub's private vulnerability reporting for this repository: open the repository's Security tab (labelled "Security and quality" in GitHub's current documentation) and select "Report a vulnerability". Do not report vulnerabilities in public issues, pull requests or discussions.

Include:

- the plugin and version, or the script and commit;
- a description of the problem and its impact;
- the steps to reproduce it, with the smallest example that shows it;
- your Claude Code version and operating system;
- whether you want to be named in the fix notes.

Do not include credentials, client data or personal data in a report. Redact them from logs and screenshots first.

Private vulnerability reporting works only while the repository owner has it enabled, and GitHub offers it for public repositories. If the "Report a vulnerability" button is not shown, do not post the details publicly; open an issue that asks for a private contact without describing the vulnerability.

## What to expect

The maintainers handle reports on a best-effort basis. This policy sets no response or fix time. When a report is accepted, the fix is released as a new plugin version with a `CHANGELOG.md` entry, and the report is closed with the version that contains the fix.

There is no bug bounty.

## Scope

In scope:

- the plugins under `plugins/` (skills, agents, scripts and templates that ship in them), for example a script that writes outside its working directory, runs unexpected commands, or sends data to a host the documentation does not name;
- the build, check and install-parity scripts under `scripts/`;
- the CI workflow, its pinned actions and its helper scripts under `.github/`;
- the marketplace catalog in `.claude-plugin/marketplace.json`.

Out of scope:

- vulnerabilities in third-party products that the plugins work with or depend on, such as Claude Code, Pega Platform and its Infinity Authoring plugin, Tricentis Tosca, Playwright, Confluence or the social platforms that `author-voice` drafts for; report those to their vendors;
- vulnerabilities in the systems you connect the plugins to;
- behaviour that depends on prompts you or a third party wrote, such as a model producing different output from the same instruction;
- findings that need an attacker who already controls your machine, your Claude Code settings or your repository.

## What the plugins do on your machine

The repository README describes this in [Security and privacy](README.md#security-and-privacy). In short:

- No plugin installs hooks, guards or an MCP server of its own.
- `casework` ships three Node.js scripts (`check_effective_config.mjs`, `port_owner.mjs`, `set_base_url.mjs`) that check and set the configuration of Pega's Infinity Authoring plugin and find which local process owns a port.
- `author-voice` ships `scripts/lint.py`, which checks a draft locally.
- `test-port` ships a Node.js command-line tool (`scripts/t2p.mjs`) that reads Tosca only through Commander's own MCP server, read-only, and generates and verifies a Playwright project. It requires https for a remote Tosca address unless `--allow-insecure` is passed.
- `aidd-orchestrator` creates task files and agent definitions in your project only after you approve them.
- The plugins can make Claude change the systems you connect, through your own tools, connectors and permission prompts. Claude Code's permission prompts and the access controls of the connected systems remain in force.

Do not place credentials or client data in prompts or repositories.
