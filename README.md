# Devran skills

[![CI](https://github.com/devran-ai/skills/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/devran-ai/skills/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE.txt)

Claude Code plugins and agent skills for test engineering, case-based application work, wiki writing, author-voice drafting, AI-driven-development orchestration and production-readiness assessment. This repository is also a Claude Code plugin marketplace named `devran`.

> **Status: pre-release.** `casework` and `aidd-orchestrator` have published releases (2026-12-18); the other plugins have release drafts that are built but not published, and their catalog tags are not promoted yet. The repository is public at the time of writing; it can be switched to private, and then the notes on access below apply. Installing from GitHub worked for the six earlier plugins on 2026-11-21 and for `production-readiness` and `model-testing` on 2026-12-01, with git credentials ([docs/compatibility.md](docs/compatibility.md#install-from-the-github-marketplace)); while the repository is private it is not open to anyone without access to it.

**Independent project.** Not affiliated with, endorsed by or sponsored by Anthropic, PBC; Pegasystems Inc.; Tricentis GmbH; Microsoft Corporation; or Atlassian Pty Ltd, nor, for `author-voice`, by the social platforms its channel guides name. Product names are used only to describe compatibility. See [Trademarks and non-affiliation](#trademarks-and-non-affiliation).

## Contents

- [Packages](#packages)
- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)
- [Versioning and long-term support](#versioning-and-long-term-support)
- [Security and privacy](#security-and-privacy)
- [Quality gates](#quality-gates)
- [Repository layout](#repository-layout)
- [Contributing](#contributing)
- [License](#license)
- [Trademarks and non-affiliation](#trademarks-and-non-affiliation)

## Packages

| Plugin | Version | What it does | Works with |
|---|---|---|---|
| [`casework`](plugins/casework/README.md) | 1.1.1 (skill 4.2.1) | Designs, builds and tests case-based applications: case design, stories, rule fixes, PegaUnit, logs and results. | Pega Platform and Pega Infinity, through Pega's Infinity Authoring plugin |
| [`model-testing`](plugins/model-testing/README.md) | 1.0.5 (skill 2.1.4) | Explains failed runs, errors and logs; reviews Modules; writes TestCases, TCPs and ExecutionLists. | Tricentis Tosca Commander (MCP server, TCShell or TCAPI) |
| [`test-port`](plugins/test-port/README.md) | 1.0.4 | Migrates Tosca tests to a layered Playwright Test framework in TypeScript and proves every migrated test. | Tricentis Tosca and Playwright Test; optional Pega layer |
| [`wiki-pages`](plugins/wiki-pages/README.md) | 1.0.1 (skill 1.2.3) | Writes, updates and reviews wiki pages such as runbooks, how-to guides and knowledge articles, and prepares them for publication. | Confluence and other wikis |
| [`author-voice`](plugins/author-voice/README.md) | 2.0.3 (skill 2.0.3) | Drafts and reviews posts, articles and replies in your own voice, with an independent read-only reviewer agent. Never publishes. | LinkedIn, blogs and other channels (drafts only) |
| [`aidd-orchestrator`](plugins/aidd-orchestrator/README.md) | 1.3.1 (skill 1.6.1) | Turns a Claude Code session into an orchestrator: scores and routes work to subagents and gates changes on re-run tests plus an independent review. | Claude Code |
| [`production-readiness`](plugins/production-readiness/README.md) | 1.0.0 (skill 1.0.0) | Scores a project for production readiness across 10 audit domains, applies blocker rules for security and quality, cites evidence for every point and leaves the Go/No-Go to you. | Claude Code, any stack |

### Distribution channels

| Package | Marketplace (`<plugin>@devran`) | Installer package | Plugin ZIP | Skill ZIP for upload (claude.ai, Claude Desktop, Claude API) |
|---|---|---|---|---|
| `casework` | Ran; needs `infinity-authoring` from Pega's marketplace to load | Built and checked in CI | Ran | Ran on claude.ai; Claude API not tried |
| `model-testing` | Ran | Built and checked in CI | Ran | Ran on claude.ai; Claude API not tried |
| `test-port` | Ran | Built and checked in CI | Ran | Not offered |
| `wiki-pages` | Ran | Built and checked in CI | Ran | Ran on claude.ai; Claude API not tried |
| `author-voice` | Ran | Built and checked in CI | Ran | Ran on claude.ai; Claude API not tried |
| `aidd-orchestrator` | Ran | Built and checked in CI | Ran | Not offered: Claude Code only |
| `production-readiness` | Not run yet (no release) | Built and checked locally; CI not run yet | Not run yet | Not offered: Claude Code only |

A channel counts as supported for a package only after a real scenario has run on it. **Ran** is the record in [docs/compatibility.md](docs/compatibility.md): marketplace installs on 2026-11-21, one scenario per plugin in Claude Code (loaded from the plugin ZIP) and per skill ZIP on claude.ai. Versions: the scenarios ran on `casework` 1.0.6, `model-testing` 1.0.4, `wiki-pages` 1.0.0 and `author-voice` 2.0.2 (one or two patch releases behind the table) and on the current `test-port` and `aidd-orchestrator`; the marketplace installs ran on `casework` 1.0.7 and the current version of the other five. Claude Desktop and the Claude API were not tried. The installer package is the installer that was run by hand on macOS and on Windows runners and a Windows VM before it moved into this repository ([record](docs/compatibility.md#installer-packages)); the `installer` CI job now runs it on every change (see [Quality gates](#quality-gates)).

## Requirements

| Requirement | Applies to | Notes |
|---|---|---|
| Claude Code 2.1.215 or later | All plugins | CI runs validation, install parity and the installer job with Claude Code 2.1.326 on Linux, macOS and Windows (the installer job on Linux and Windows only), and validation plus install parity with 2.1.215 on Linux. 2.1.215 also installed all six plugins from the GitHub marketplace on macOS; no scenario ran on it. Older versions are not tested. |
| Claude Code 2.1.292 or later | `aidd-orchestrator` | Needed for per-call subagent model and effort. On older versions the defaults in the agent files apply. |
| `unzip` and `shasum`, or PowerShell 5.1 | Installer packages | macOS and Linux: `bash`, `unzip` and `shasum` (macOS has them). Windows: Windows PowerShell 5.1, which is built in. The installer also needs the `claude` command. |
| Pega's Infinity Authoring plugin (`infinity-authoring`) | `casework` | Installed from Pega's own marketplace; not redistributed here. Live authoring and test runs need it; design advice and analysis of pasted material do not. |
| Tricentis Tosca Commander on Windows | `model-testing`, `test-port` | Needed for live work against Tosca; analysis of pasted logs, errors and exports works anywhere. The MCP path needs Tosca client Patch 1 or later. The Playwright projects that `test-port` generates also run on other operating systems; see its README. |
| Node.js 22 or later | `test-port` | The migration tooling runs on Node.js. Verification uses the target project's own dependencies (run `npm ci` there first). |
| Node.js | `casework` | The configuration scripts are Node.js scripts. |
| Python 3.8 or later | `author-voice` | The lint script runs on Python 3.8 or later. |
| Web search and code execution | `author-voice` | Used for the platform check and the lint script; without them the answer names the step that did not run. |
| Long paths on Windows | All plugins on Windows | CI measures the install paths on a Windows runner and fails when the longest path plus a 40-character margin reaches 260 characters; user names longer than 20 characters are not covered (see [docs/ci.md](docs/ci.md)). Run `git config --global core.longpaths true`. |

## Installation

Use one route per plugin; the same skill installed twice answers twice.

**Marketplace (Claude Code).** While the repository is private, Claude Code needs git credentials for it (`gh auth login` and `gh auth setup-git` provide them); a public repository needs none. Add the catalog once, then install the plugins you need:

```text
/plugin marketplace add devran-ai/skills
```

```bash
claude plugin install casework@devran
```

Replace `casework` with any plugin name from [Packages](#packages). Claude Code does not update plugins from third-party marketplaces automatically.

**Installer package (Claude Code, no `/plugin` commands).** Each plugin release carries `<plugin>-install.zip`: the plugin ZIP, installers for macOS and Windows, a README, the guides and a checksum file. The combined package for all seven is built from a clone:

```bash
node scripts/build-installers.mjs --out dist-install
```

Close Claude first (on Windows the installer refuses while Claude runs), unzip, then double-click `install-windows.cmd` or `install-mac.command`, or run `bash install.sh [plugin ...]`. The installer checks the SHA-256 first, installs `<name>@devran` for the current user from a local marketplace folder and keeps the previous version. Details and removal: [docs/installation.md](docs/installation.md#installer-packages).

**Release ZIPs.** A release draft holds the plugin ZIP, the skill ZIP where offered, the install package and `SHA256SUMS.txt`. Verify the checksum before you install or upload a ZIP.

Further guides:

- [docs/installation.md](docs/installation.md): marketplace install, team rollout through `.claude/settings.json`, installer packages, release ZIPs, offline use and checksum verification.
- [docs/migration.md](docs/migration.md): moving from the earlier private distributions and the former plugin names.
- [docs/troubleshooting.md](docs/troubleshooting.md): plugin cache, missing commands, dependencies, Windows long paths and checksum mismatches.
- [docs/compatibility.md](docs/compatibility.md): where each package has been run with a real scenario, per surface.

## Usage

After installation, Claude loads a skill automatically when a request matches its description. You can also start it directly:

| Plugin | Start directly |
|---|---|
| `casework` | `/casework:casework` |
| `model-testing` | `/model-testing:model-testing` |
| `test-port` | `/test-port:migrate` |
| `wiki-pages` | `/wiki-pages:wiki-pages` |
| `author-voice` | `/author-voice:author-voice` |
| `aidd-orchestrator` | `/aidd-orchestrator:aidd-orchestrator` |
| `production-readiness` | `/production-readiness:production-readiness` |

Claude Code's documentation names plugin skills as `/<plugin>:<skill>`, so the commands above have that form. Whether a bare `/<skill>` also reaches these plugin skills is not yet verified for this repository; use the namespaced form. Each plugin's README describes its scope, prerequisites and examples.

## Versioning and long-term support

- **Semantic versions per plugin.** Each plugin and each skill has its own version. A change to a skill always produces a new version of the plugin that ships it.
- **Immutable releases.** A fix always gets a new version; published release assets are never replaced, and a tag under a published release (`<plugin>--v<version>`) is never moved or deleted.
- **Pinned catalog.** Catalog entries point to a release tag. Pinning each entry to the exact commit the release was built from is planned for the first promotion.
- **Long-term support (LTS).** Each release line below has a 12-month maintenance window from its start date. LTS is a best-effort maintenance window for security and bug fixes, not a contractual support commitment. The start dates are those of the original release lines and continue unchanged in this repository. The environments each plugin is maintained for are listed in its README.

| Plugin | Plugin version | LTS release line | LTS start |
|---|---|---|---|
| `casework` | 1.1.x | skill 4.2.x | 2026-12-09 |
| `model-testing` | 1.0.5 | skill 2.1.x | 2026-11-17 |
| `wiki-pages` | 1.0.1 | skill 1.2.x | 2026-11-17 |
| `test-port` | 1.0.4 | plugin 1.0.x | 2026-11-17 |
| `author-voice` | 2.0.3 | skill 2.0.x | 2026-11-18 |
| `aidd-orchestrator` | 1.3.1 | skill 1.6.x | 2026-12-09 |

The LTS line is the skill version line where a plugin ships a skill with its own version, and the plugin version line otherwise.

The plugins were renamed on 2026-11-20 to names without third-party trademarks; version numbers continue. Each `CHANGELOG.md` records the former name.

## Security and privacy

- **No hooks and no bundled MCP servers.** No plugin installs hooks, guards or an MCP server of its own.
- **Scripts that can run on your machine:**
  - `casework`: `check_effective_config.mjs`, `port_owner.mjs` and `set_base_url.mjs` check and set the Pega plugin's configuration and find which local process owns a port.
  - `author-voice`: `scripts/lint.py` checks a draft locally.
  - `test-port`: `scripts/t2p.mjs` and its modules analyse a Tosca workspace and generate and verify a Playwright project. It reads Tosca only through Commander's own MCP server, read-only (`t2p extract` and `t2p results`). The server normally runs on `localhost`; a remote address can be given with `--url`, which requires https unless `--allow-insecure` is passed. Its environment check queries the configured npm registry for `@playwright/test`. It runs the target project's own Playwright, TypeScript and ESLint, and does not install packages itself.
- **Generated projects.** `test-port` writes a Playwright project that includes its own helper scripts (`scripts/check-ci.mjs`, `scripts/scan-secrets.mjs`) and, on request, a CI workflow. Its environment check also probes local ports for the Tosca MCP server.
- **Changes to your systems.** The plugins can make Claude change the systems you connect, such as a Pega application, a Tosca workspace, a wiki or your repository, through your own tools, connectors and permission prompts. `aidd-orchestrator` creates task files and agent definitions in your project only after you approve them. Each plugin's README describes its boundaries.
- **Data boundary.** Plugins work on the files, workspaces and systems you point them at. Do not place credentials or client data in prompts or repositories.
- **Reporting a vulnerability.** See [SECURITY.md](SECURITY.md). Do not report security issues in public issues.

## Quality gates

Every pull request and every push to `main` runs [CI](.github/workflows/ci.yml) on Linux, macOS and Windows:

- `claude plugin validate --strict` for all seven plugins;
- unit tests for the packaging, check and parity tooling;
- a deterministic package build with `SHA256SUMS.txt`, and package checks: frontmatter limits for uploadable skills, `LICENSE.txt` and `NOTICE.txt` in every ZIP, line endings and the Windows path budget;
- installer packages: built from the same ZIPs and checked (files, checksums, line endings, exec bits, plugin ZIPs equal to `dist/`), then run for real on Linux and Windows in an isolated Claude configuration (`installer` job): the combined and a per-plugin package, a missing ZIP, uninstall, the launchers, and on Windows the refusal while a process named `claude` runs;
- install parity: each plugin is installed into an empty Claude Code configuration directory and compared file by file with its release ZIP;
- a Windows checkout with `core.autocrlf=true`, to prove line endings stay LF;
- a Windows install-path measurement against the 260-character limit;
- validation and install parity on the oldest Claude Code client in use (2.1.215, Linux);
- a secret scan of the full history with a pinned, checksum-verified gitleaks.

Workflow actions are pinned to commit SHAs, CI permissions are read-only, and no CI step calls a model or uses a secret. A separate [release workflow](.github/workflows/release.yml) runs only when a release tag is pushed: it builds one plugin from the tag commit, checks it, and creates a draft release with the ZIPs, the plugin's install package and `SHA256SUMS.txt` (and, once the repository is public, an attestation; a draft built while it is private is marked not attested and is never published); it never publishes. Details: [docs/ci.md](docs/ci.md), [docs/packaging.md](docs/packaging.md), [docs/maintenance.md](docs/maintenance.md) (release, promotion, yank, LTS backport, company snapshot) and [docs/baseline.md](docs/baseline.md).

## Repository layout

```text
.claude-plugin/marketplace.json   marketplace catalog (devran)
plugins/<plugin>/                 one folder per plugin: plugin.json, skills/, agents/, scripts/, templates/,
                                  README.md, CHANGELOG.md, LICENSE.txt, NOTICE.txt
installers/                       installer scripts for macOS and Windows, README and guide sources, per-plugin data for the install packages
scripts/                          build, install packages, package checks, install parity, installer runs, path measurement, release planning (Node.js 22.2+, no dependencies)
tests/scripts/                    unit tests for the tooling (node:test)
tests/<plugin>/, run-plugin-tests.mjs   plugin test suites and their runner
docs/                             installation, compatibility, migration, troubleshooting, baseline, packaging, CI and maintenance documentation
.github/                          CI and release workflows, npm lockfiles that pin the Claude Code CLI versions used in CI, Dependabot
SECURITY.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md   project policies
```

Release ZIPs and install packages (`dist/`, `dist-install/`) are build outputs and are never committed.

## Contributing

Contributions will be accepted once the repository is public. [CONTRIBUTING.md](CONTRIBUTING.md) describes the workflow and requires a Developer Certificate of Origin sign-off (`Signed-off-by`) on every commit; [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) applies to all participation. To check a change locally:

```bash
node scripts/build-dist.mjs --out dist
node scripts/build-installers.mjs --dist dist --out dist-install
node scripts/check-packages.mjs --dist dist --installers dist-install
```

## License

Licensed under the [Apache License, Version 2.0](LICENSE.txt). See [NOTICE.txt](NOTICE.txt) and the `NOTICE.txt` in each plugin. `model-testing` includes material adapted from Tricentis mcp-skills under the Apache License, Version 2.0; its third-party notice is kept with the skill. The software is provided "as is", without warranty of any kind.

## Trademarks and non-affiliation

This is an independent project. It is not affiliated with, endorsed by or sponsored by Anthropic, PBC; Pegasystems Inc.; Tricentis GmbH; Microsoft Corporation; or Atlassian Pty Ltd.

`author-voice` is not affiliated with the platforms named in its channel guides (LinkedIn, X, Instagram, YouTube, TikTok, Threads, Facebook, Reddit, Bluesky, Medium and others); their names are trademarks of their respective owners.

- Claude and Claude Code are trademarks of Anthropic, PBC.
- Pega, Pegasystems, Pega Platform and Pega Infinity are trademarks or registered trademarks of Pegasystems Inc.
- Tricentis and Tosca are trademarks or registered trademarks of Tricentis GmbH.
- Playwright and Microsoft are trademarks of Microsoft Corporation.
- Confluence and Atlassian are trademarks or registered trademarks of Atlassian Pty Ltd.
- All other trademarks are the property of their respective owners.
