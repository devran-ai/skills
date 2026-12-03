# CI

Two workflows. `.github/workflows/ci.yml` (this page, except the section [Release workflow](#release-workflow)) runs on `pull_request`, on `push` to `main` and on `workflow_dispatch`. There is no schedule. On pull requests a newer run cancels the older one; on `main` a running job is never cancelled, though GitHub may replace a queued main run by a newer one (`concurrency`). Every job has a `timeout-minutes`. `ci.yml` has `permissions: contents: read` and nothing in it can write to the repository. `.github/workflows/release.yml` runs only when a release tag is pushed and is described in [Release workflow](#release-workflow); it is the only workflow with a write permission.

Nothing in CI calls a model, sets `ANTHROPIC_API_KEY` or uses a secret. The Claude Code CLI is used only for `plugin validate`, `plugin marketplace add`, `plugin install`, `plugin list` and `--version`. Locally these commands ran with an empty config dir and no login. If a CLI version starts to ask for a login, the job fails with that message; do not add credentials, record it here and pin an older CLI instead.

## What each job proves

| Job | Runs on | Proves |
|---|---|---|
| `checks` | ubuntu, macOS, Windows | Checkout is complete and LF-only (`.github/scripts/check-checkout.sh`); `claude plugin validate --strict` passes for all seven plugins and for the marketplace catalog (`plugin validate . --strict`); every unit test file passes (one process per file); the plugin suites pass (below); `build-dist` works; `check-packages` passes (all rules, no expected failure): tree, catalog entries, and a complete `dist/` whose `SHA256SUMS.txt` matches every ZIP |
| `windows-autocrlf` | Windows | With `core.autocrlf=true` and `core.longpaths=true` set before checkout, `.gitattributes` still yields LF in the working tree (`git ls-files --eol` has no `crlf`/`mixed`, no CR byte under `plugins/`), and the unit tests pass |
| `install-parity` | ubuntu, macOS, Windows | `check-install-parity.mjs` installs every plugin from a throwaway catalog into an empty config dir; installed trees equal the ZIPs; `gitCommitSha` equals the commit; the caller's own config is unchanged |
| `installer` | ubuntu, Windows | The install packages (`build-installers`) pass the `install-*` rules of `check-packages`, and the installers run for real, in an isolated `CLAUDE_CONFIG_DIR` and `DEST`: the combined package installs all seven plugins and each installed tree equals its plugin ZIP; a per-plugin package installs exactly its plugin and a second package adds one; a plugin name whose ZIP is missing fails and changes nothing; `--uninstall` removes everything; the launcher runs without a terminal. On Windows also: a fake running Claude blocks install and uninstall and `-Force` passes (details below) |
| `windows-path-budget` | Windows | Installs all seven plugins into the default config dir (`<home>\.claude\plugins`) and measures the real path lengths (`scripts/measure-install-paths.mjs`); fails when an installed plugin left no `cache\devran\<plugin>` directory to measure |
| `oldest-client` | ubuntu | Validate (plugins and catalog) and install parity on the oldest Claude Code version known to be in use (2.1.215) |
| `secret-scan` | ubuntu | `gitleaks git` finds no secret in the full history |

**Plugin tests (`checks`).** The step `node tests/run-plugin-tests.mjs` runs the suites of the plugins: `test-port` (unit checks of the generator helpers), `casework` (the three `.mjs` scripts, driven by Python tests) and `author-voice` (the linter).

- **Pull requests:** light mode on all three operating systems: no browser, no npm install, no network. About 10 to 20 seconds per leg.
- **Push to `main` and `workflow_dispatch`:** the Linux leg also runs full mode: `npm ci --ignore-scripts` in `tests/test-port` from its lockfile (`@playwright/test` 1.65.0, `typescript` 6.0.3, `playwright-bdd` 9.2.1), `playwright install --with-deps chromium`, then the end-to-end suites of `test-port` with real Playwright against local fixture apps (a mock Tosca MCP server and a fake Pega; nothing leaves the runner, apart from the npm and Playwright downloads). macOS and Windows stay light.
- **Manual runs:** `workflow_dispatch` can start on any branch, and every manual run is full mode on Linux: about 17 billed minutes for the Linux leg alone (one measured run). Start one only when the Playwright suites must be proven before a merge.
- **Switch:** `PLUGIN_TESTS_FULL_ON_PR` at the top of `ci.yml` (`'0'` now). Set it to `'1'` to run full mode on pull requests too, and change the job limit of `checks` as its comment says (pull requests keep a 20-minute job limit otherwise).
- **Local only, never in CI:** `node tests/run-plugin-tests.mjs --full --floor` also installs Playwright 1.44.1 and TypeScript 5.4.5 from the npm registry into a temp project (the support-floor compile proof). That install has no lockfile, so it is not part of CI; it uses `--ignore-scripts`. `--deep` adds the long every-check mutation passes of `style2` (about 40 more minutes on a laptop).

Every suite is a child process with its own timeout, in the process group of the runner. The limits nest (`tests/plugin-limits.mjs` checks it): suite cap, then lane, then `--test-timeout`, then the runner cap (76 minutes), then npm ci and browser install (5 and 8 minutes) inside the step limit (100 minutes), inside the job limit (115 minutes). A hung suite is therefore named and stopped by the runner, not by a step limit. At the runner cap, or on SIGTERM/SIGINT, the runner sends SIGTERM to the whole group (suites remove their temp folders and stop their servers), and SIGKILL after 25 seconds. Every Playwright run writes into a fresh temp folder that is removed at the end. A missing Python 3 fails the step on CI (it only skips on a developer machine).

Coverage is Node's built-in (`--experimental-test-coverage`, macOS and Linux) for `plugins/test-port/scripts` and the three `casework` scripts, printed in the `checks` log as a table; the full-mode Linux leg is the one to read (light mode alone counts only the unit suite). `author-voice` line coverage comes from the standard-library `trace` module and is printed as one line in the same log (only the part of the linter that the tests call in-process; its command-line mode is not traced). No coverage tool is installed. On Windows the coverage table is off and the `casework` process-owner checks (`lsof`, `ps`, `bash`) skip with a printed reason.

`install-parity` and `windows-path-budget` use `github.sha`: the commit that was checked out. On a pull request that is the merge commit, which is what would land on `main`. The PR head commit is not used because a shallow merge checkout does not contain it, and building one commit while installing another would test nothing. `build-dist`, `check-packages` and the install all use that one commit.

Windows jobs set `core.longpaths=true` before checkout, because without it a long path can be dropped silently. `check-checkout.sh` fails the job when any tracked file is missing from the working tree or the working tree differs from the commit.

**Installer job (`installer`).** `scripts/check-installers.mjs` is the one script behind it (scenarios a to f, and g with `--standalone`), so the same run works locally. It builds nothing itself: the job builds `dist/`, `dist-install/` and a standalone build `dist-install-standalone/` (`build-installers.mjs --only model-testing,test-port`) first and runs `check-packages --installers` on `dist-install/`. Scenario g takes the standalone packages: no other plugin name and no `devran-install` in any of their files, a first and a second package install, the Result block shows each plugin once with one `Status:` line, a standalone package installed over a catalogue that holds every plugin leaves them all in place, and its `--uninstall` removes the whole catalogue.

| Scenario | What runs | Passes when |
|---|---|---|
| a | Unpack `devran-install.zip`, run the installer | Exit 0; `installed_plugins.json` lists every `<name>@devran`; `scripts/manifest.mjs --compare` of each installed tree with its ZIP in `dist/` is equal (`.in_use` excluded) |
| b | Unpack a per-plugin package, run it; then a second package | Only that plugin is installed after the first run, both after the second; both trees equal their ZIPs |
| c | Run a package with the name of a plugin whose ZIP it does not hold, on an empty and on an installed config | Non-zero exit; nothing installed or created; the installed state is unchanged |
| d (Windows) | Copy `PING.EXE` to `claude.exe`, start it (a process named `claude`, the name `Get-Process -Name claude` matches for the desktop app and for Claude Code), then install, uninstall, `-Force` install, `-Force` uninstall | The first two exit non-zero with "Claude is running" and change nothing; the `-Force` runs exit 0 |
| e | Install the combined package, then `--uninstall` | Exit 0; nothing installed; `devran` marketplace not registered; `DEST/devran` replaced by a kept `devran.removed-*` folder |
| f | Windows: `cmd /c install-windows.cmd` with an empty stdin. macOS and Linux: `bash install-mac.command` with only Enter on stdin | Exit 0; the plugin is installed |

Every child process gets its own `CLAUDE_CONFIG_DIR` and `DEST` under the system temp dir; `claude` is found through `PATH` (a shim on POSIX, the CLI's folder on Windows) like for a user, and the installers run as users run them: `bash install.sh` on macOS and Linux, `powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1` (Windows PowerShell 5.1) on Windows. Nothing calls a model or needs a login. The macOS and Windows behaviour of the installers was verified before they moved into this repository; the Ubuntu leg is new and runs the same `install.sh` (it needs `unzip` and `shasum`, both on the runner image); whether that leg is green is a first-run question. The job has no macOS leg (cost decision): the Linux leg covers `install.sh`, and the macOS run was done by hand ([compatibility.md](compatibility.md#installer-packages)). A checkout without `installers/` (an LTS branch cut earlier) skips every real step of the job after a first step that checks for `installers/install.sh`. The job runs locally on macOS and Linux with `node scripts/check-installers.mjs --installers dist-install --dist dist` (scenario d only exists on Windows).

## Cost while the repository is private

While the repository is private, GitHub bills Actions minutes with multipliers: Linux 1x, Windows 2x, macOS 10x. Each job is rounded up to whole minutes.

Measured on the 4th pull-request run (before the catalog validation steps were added, which cost a few seconds per job): every job took 16 to 50 seconds, so each job bills 1 minute. One full run is therefore about **32 billed minutes**:

| Runner | Jobs | Billed minutes |
|---|---|---|
| ubuntu (1x) | `checks`, `install-parity`, `oldest-client`, `secret-scan` = 4 | 4 x 1 = 4 |
| Windows (2x) | `checks`, `install-parity`, `windows-autocrlf`, `windows-path-budget` = 4 | 4 x 1 x 2 = 8 |
| macOS (10x) | `checks`, `install-parity` = 2 | 2 x 1 x 10 = 20 |
| **Total** | | **about 32** |

The `installer` job (2 legs: ubuntu, Windows) came after this measurement and is **not measured; the figures here are an estimate**. It has the same checkout, Node and CLI setup as `install-parity` (one billed minute per leg in the measurement above), plus two builds, the package checks and the installer scenarios (five scenarios on Linux, six on Windows; about 35 seconds of scenarios on a laptop, and runners are slower). Assumed: about 2 billed minutes per leg. That adds about 2 ubuntu minutes and 4 Windows minutes (2 x 2), roughly **6 billed minutes per full run on top of the 32 above**, with a plausible range of 4 to 10. The macOS leg was left out on purpose (it would add 10 to 20). Replace this paragraph with the measured numbers after the first runs.

**Plugin tests, billed minutes.** Measured on a fast laptop (macOS, 2 lanes, coverage on): light 7 seconds; full 15 minutes (the long `e2e` suite alone in one lane takes 11 to 15). Measured once, on the first push to `main` with full mode (2026-11-20; one run, so treat it as an indication): the plugin tests took 936 seconds and the Linux `checks` job 16 minutes in all (17 billed minutes, against 1 in light mode). Light mode adds 10 to 20 seconds to each `checks` leg; a leg that crosses a whole-minute boundary adds one billed minute (x10 on macOS).

| Run | Plugin tests | Billed minutes added | Whole run |
|---|---|---|---|
| Pull request | light on 3 OS | 0 to 13 (3 legs; 0 if no leg crosses a minute) | 32 to 45 |
| Push to `main`, `workflow_dispatch` | light on 3 OS; full on Linux | about 16 (Linux, 1x; one measured run) plus 0 to 13 | about 48 to 61 |
| Pull request with `PLUGIN_TESTS_FULL_ON_PR: '1'` | same as push | same as push | about 48 to 61 |

The GitHub timing API (`/actions/runs/{id}/timing`) returned 0 billable milliseconds for this run, so it cannot confirm the figure. The organisation billing page is the authoritative source; check it after a few runs. The two macOS jobs are 20 of the 32 minutes. Levers, in order of effect:

- Run `install-parity` on macOS only on pushes to `main`: add `if: matrix.os != 'macos-latest' || github.event_name == 'push'` to that job's steps, or drop `macos-latest` from its matrix. Saves 10.
- Merge `install-parity` into `checks` per operating system (one checkout, Node setup and CLI install instead of two). Saves up to about 13 (one job less per operating system: 1 + 2 + 10) if the merged job still bills 1 minute; it bills 2 if it grows past 60 seconds.
- Push fewer commits to open pull requests. `cancel-in-progress` already stops superseded runs.

Nothing is cached, so no cache needs a token or storage.

## Release workflow

`.github/workflows/release.yml` runs on `push` of a tag that matches `*--v*` (`<plugin>--v<version>`, or `<plugin>--v<version>-test.<n>` for a dry run). It has no other trigger and no schedule. It never publishes: it creates a draft release that the owner reviews and publishes. The procedures (release, dry run, promotion, yank, LTS backport, snapshot) are in [maintenance.md](maintenance.md).

| Job | Runs on | Permissions | Proves or does |
|---|---|---|---|
| `build` | ubuntu | `contents: read` | Plans the release with `scripts/release-plan.mjs`; checks that the tag commit equals the event commit and is reachable from `origin/main` or `origin/lts/*` (an accident guard, not access control: the workflow file comes from the tagged commit, so whoever can push a tag or an `lts/*` branch can change what runs; restricting tag and `lts/**` creation is an owner decision for T-11); stops when a release for the tag exists; `plugin validate --strict` (plugin and catalog); one `build-dist` from the tag commit; `build-installers --dist dist --out dist-install` from the same commit; `check-packages --commit <sha> --installers dist-install`; `check-install-parity --plugin <plugin> --sha <sha>`; copies only the plugin's assets (its plugin ZIP and skill ZIPs from `dist/`, its `<plugin>-install.zip` from `dist-install/`), writes and checks a fresh `SHA256SUMS.txt` (each line must equal a line of `dist/SHA256SUMS.txt` or of `dist-install/SHA256SUMS.txt`, which `check-packages` verified); uploads them as a workflow artifact (7 days) |
| `publish` | ubuntu | `contents: write`, `id-token: write`, `attestations: write` | Downloads the artifact and checks it again; reads the repository visibility from the API; when public, attests the files (`actions/attest`, build provenance, one attestation for all assets), otherwise marks the draft notes "Not attested"; checks again that no release exists and that the remote tag still points to the build commit; `gh release create --draft --verify-tag` (`--prerelease` for test tags); checks that the draft holds exactly the planned files (read with `gh release view <tag>`, which finds a draft that the REST release list can leave out; retried for up to about 30 s); writes the checksums and, when attested, the `gh attestation verify` commands to the job summary (otherwise a line saying the attestation was skipped and why) |

Properties: `concurrency` is per tag and never cancels a run; every job has a `timeout-minutes` (20 and 10); no `${{ }}` value is expanded inside a `run:` script (tag, title and asset names go through `env:`); the Node and Claude Code CLI pins are the same as in `ci.yml`; no model is called and the only credential is the job's `GITHUB_TOKEN`. A draft release may be invisible to the read-only token, so the `publish` job repeats the "no release exists" check with its write token right before it creates the release.

**Cost.** One Ubuntu job (`build`, 1x) and one short Ubuntu job (`publish`, 1x) per tag, each rounded up to whole minutes. Measured in the first dry run: `build` 28 s and `publish` 10 s, so about 2 billed minutes per tag (each job rounded up to a whole minute; the run's timing API reported 0 ms billable). A dry run costs the same as a release.

**Attestation.** Only while the repository is public (owner decision); then the step is required and a failure stops the release. The `actions/attest` documentation states that attestations in private repositories need a GitHub Enterprise Cloud plan, and this organisation is on the Free plan, so drafts built while the repository is private carry a "Not attested" warning in their notes and are never published; they are rebuilt after the repository is public ([maintenance.md](maintenance.md#7-rebuild-a-not-attested-draft-after-the-repository-is-public)). The visibility is read from the API at run time because a re-run reuses the original event payload.

**Dry-run record.** One row per dry run.

| Date (UTC) | Test tag | Commit | Result | Billed minutes | Visibility | Attestation |
|---|---|---|---|---|---|---|
| 2026-11-21 | `wiki-pages--v1.0.0-test.1` | `a2f8e90` | success: one draft, prerelease, titled `wiki-pages 1.0.0 (test 1) (not attested)`, notes starting with the not-attested and test-release warnings, holding `wiki-pages-1.0.0.zip`, `wiki-pages-v1.2.2-lts.zip` and `SHA256SUMS.txt`; the downloaded files passed `shasum -a 256 -c` and were byte-identical to a local macOS build of the same commit | about 2 (jobs of 28 s and 10 s) | private | skipped (repository not public) |
| 2026-11-21 | six test tags at `fee5057` (`aidd-orchestrator--v1.0.1-test.1`, `author-voice--v2.0.2-test.1`, `casework--v1.0.6-test.1`, `model-testing--v1.0.4-test.1`, `test-port--v1.0.3-test.1`, `wiki-pages--v1.0.0-test.2`) | `fee5057` | six complete drafts (right assets, `shasum -a 256 -c` OK, byte-identical to a local macOS build); five runs green, the casework run red only at the post-create asset check, which read the release list 0.4 s after the create call and saw no assets (the draft itself was complete). The check now retries (up to 6 reads, 5 s apart, uploaded assets only); not yet confirmed by a run. First runs under the GitHub-owned-only, SHA-pinned actions policy | about 2 per tag | private | skipped (repository not public) |

The draft was deleted first, then the test tag, as in [maintenance.md](maintenance.md#2-dry-run-with-a-test-tag) step 8.

**Local reproduction.** `node scripts/release-plan.mjs --tag <tag> --commit HEAD --notes <file>` prints the plan; the build and check steps are the ones under [Reproducing a job locally](#reproducing-a-job-locally). The Bash steps of the workflow use `mapfile` (Bash 4 or later); the macOS system Bash is 3.2, so run them on Linux.

## Pins and how to bump them

Everything that runs in CI is pinned to an exact version. No range, no `latest`.

| What | Pin | Where |
|---|---|---|
| `actions/checkout` | `3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1) | `ci.yml`, `release.yml` |
| `actions/setup-node` | `949feb2413d6458794dcd2491c4babbbce0c15c1` (v7.1.0) | `ci.yml`, `release.yml` |
| `actions/upload-artifact` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` (v7.0.2) | `release.yml` |
| `actions/download-artifact` | `9000827ccba6bdab643e8b6fd33ac0654aef8333` (v8.0.2) | `release.yml` |
| `actions/attest` | `1e69f48acb82d1966a394da916b4c1698aa569d6` (v4.2.2) | `release.yml` |
| Node | 22.23.2 | `NODE_VERSION` in `ci.yml` and `release.yml` (change both) |
| Claude Code CLI (main) | 2.1.326 | `CLAUDE_VERSION` in `ci.yml` and `release.yml` (change both), `.github/claude-cli/2.1.326/` |
| Claude Code CLI (oldest client) | 2.1.215 | `CLAUDE_OLDEST_VERSION` in `ci.yml`, `.github/claude-cli/2.1.215/` |
| gitleaks | 8.30.1, linux x64 tarball SHA-256 `551f6fc8...470eb` | `GITLEAKS_VERSION`, `GITLEAKS_SHA256` in `ci.yml` |

**Actions.** Every `uses:` is a full 40-character commit SHA with a trailing `# vX.Y.Z` comment. `.github/dependabot.yml` opens one grouped weekly pull request (at most two open) that updates the SHA and the comment together. To bump by hand, look the tag up and check it resolves to a commit:

```
gh api repos/actions/checkout/git/ref/tags/v7.0.1 --jq '.object.type + " " + .object.sha'   # commit <sha>
gh api repos/actions/checkout/commits/v7.0.1 --jq .sha                                      # same sha
```

Both calls must print the same SHA. A tag that points to a tag object (`tag` instead of `commit`) must be dereferenced; the second call does that. The local action `./.github/actions/setup-claude` is in the repository and is not pinned.

**Node.** Use an exact `22.x.y` that is at least 22.2.0. ZIP checksums depend on the zlib inside Node, so the pin keeps builds comparable between runs. Check that the version exists at `https://nodejs.org/dist/index.json`.

**Claude Code CLI.** It is installed from the official npm package `@anthropic-ai/claude-code` with `npm ci` against a committed lockfile, so every tarball (the package and its per-platform native binary) is checked against an integrity hash before any install script runs. Not `npm install -g`, no range. To bump:

```
mkdir -p .github/claude-cli/<new> && cd .github/claude-cli/<new>
# package.json: same as the existing one with the new exact version
npm install --package-lock-only --ignore-scripts
```

Then change `CLAUDE_VERSION` (or `CLAUDE_OLDEST_VERSION`), delete the old directory and run CI. Bump the main pin only after a local `claude plugin validate --strict` and a parity run on the new version. The oldest-client pin moves only when the oldest client in use changes.

**gitleaks.** Take the version, then the SHA-256 of `gitleaks_<version>_linux_x64.tar.gz` from the release's `gitleaks_<version>_checksums.txt`, and confirm it with `gh api repos/gitleaks/gitleaks/releases/tags/v<version> --jq '.assets[] | select(.name=="gitleaks_<version>_linux_x64.tar.gz") | .digest'`. The job verifies the downloaded tarball against the pinned hash and against the release checksums file before it extracts or runs anything. Rule: any downloaded binary is verified before it runs.

**Runner images.** `ubuntu-latest`, `macos-latest` and `windows-latest` move when GitHub moves them and cannot be pinned by SHA. A red run with no repository change is first a runner image change.

## Allow-list for a known failure: `--expect-fail` (currently unused)

`check-packages` accepts `--expect-fail <rule>` for a failure with a fix already planned. It was used once, for `notice-in-zips`, until the plugin roots got their `NOTICE.txt`; the workflow no longer passes it, and CI runs plain `node scripts/check-packages.mjs --dist dist`. The implementation and its tests stay, so a future temporary failure can be declared the same way:

- The listed rule fails: its line reads `EXPECTED FAIL`, the offending paths are still printed, the summary counts it separately, exit 0.
- Any other rule fails: exit 1.
- The listed rule does not fail (PASS or UNCHECKED): exit 1 with `remove --expect-fail <rule>`. A stale flag cannot outlive the failure it covers.
- A name that is not a rule: exit 2 before any check runs.

The flag is repeatable (`--expect-fail a --expect-fail b`). Use it only for a failure with a planned fix, and name that fix in the workflow comment.

## Windows and POSIX-only behaviour

Windows has no exec bit, stores symlink targets with backslashes, and does not allow a newline in a file name. The unit tests for those behaviours skip on Windows (the skip reason is printed), and the exec-bit assertions in the build and ZIP tests run only on macOS and Linux. Install parity on Windows compares without modes (`--no-mode`), as specified. Release ZIPs must therefore be built on Linux (by the release workflow), so that exec bits are recorded. The install packages are different: their modes come from a constant in `scripts/lib/installers.mjs`, not from the file system, so they are the same on every operating system (only the plugin ZIPs inside depend on the build host).

## What stays UNCHECKED in CI

| Item | Why | Where it shows |
|---|---|---|
| `privacy-terms` rule | The term list is never in the repository or in CI, so `PRIVACY_TERMS_FILE` is unset. A repository secret was considered and left out: `check-packages` prints the matched term on a finding, and masking of a multi-line secret in logs is not guaranteed. Run it locally with `.privacy-terms.local` before a release | `UNCHECKED privacy-terms` in the `checks` log |
| `casework` load | The plugin depends on `infinity-authoring@Pega`, which CI does not install and cannot fetch. Install and file parity are checked; the plugin does not load | `UNCHECKED casework@devran ... load` in the `install-parity` log and job summary |
| Exec bit on Windows | The install parity compares file modes on macOS and Linux only (`scripts/lib/parity.mjs`) | By design |
| Real marketplace clone | Install parity uses a local catalog. A GitHub-hosted marketplace also clones the whole repository under `plugins\marketplaces\devran`; its path length is estimated, not measured (below) | Row `estimate: marketplaces/devran` in the path-budget summary |
| Model behaviour | No model is called, so skills are not run | By design |

## Windows path budget

`windows-path-budget` installs all seven plugins into the default config dir of a throwaway runner, so the prefix is the real one (`C:\Users\runneradmin\.claude\plugins\...`). `scripts/measure-install-paths.mjs` then measures every path under `plugins\` and writes a table to the job summary: per plugin the prefix up to the files, the longest absolute path and the file that causes it.

Reading the table:

- **Prefix to files**: length of `<home>\.claude\plugins\cache\devran\<plugin>\<version>\`. This is the real prefix on the runner.
- **Longest path**: absolute length of the longest entry in that group.
- **Normalised**: the longest path with the user name stretched to 20 characters, the assumption in `check-packages` (`WINDOWS_PATH_PREFIX_TEMPLATE`). The runner user is shorter, so measured plus normalised is the honest pair. A real user name longer than 20 characters is not covered; that is a stated limit.
- **Verdict**: FAIL when longest path plus 40 reaches 260 (measured), or when the normalised length plus 40 does. The job then fails and names the longest entry.
- The `estimate:` row is the longest path of a GitHub-added marketplace clone (`plugins\marketplaces\devran\plugins\<plugin>\...`), computed from the file list because a directory catalog does not create it.

The measured values are printed in the `windows-path-budget` job summary and are the source of truth; no measured number is kept in these docs. The estimate in `check-packages` (`WINDOWS_PATH_PREFIX_TEMPLATE`, a 20-character user name) is deliberately longer than the runner's, and both checks use the same limit (260) and margin (40): `scripts/lib/pathmeasure.mjs` imports them from `scripts/lib/checks.mjs`. The job also fails when a plugin that installed with exit 0 has no `cache\devran\<plugin>` group, and when `marketplace add` fails (exit 1, not an input error).

The script installs into the default config dir only inside GitHub Actions (`GITHUB_ACTIONS=true`, a throwaway runner). Anywhere else it refuses when `CLAUDE_CONFIG_DIR` is unset. It also refuses a non-empty `<config>/plugins`, but it cannot tell whether a set `CLAUDE_CONFIG_DIR` is your real config dir: locally, always point it to a dedicated, newly created temp dir.

## Reproducing a job locally

From a clean clone (`git clone --depth 1` mimics the runner):

```
bash .github/scripts/check-checkout.sh
bash .github/scripts/run-unit-tests.sh
node tests/run-plugin-tests.mjs          # light; add --full for the Playwright suites (npm ci + Chromium in tests/test-port)
node scripts/build-dist.mjs --out dist
node scripts/check-packages.mjs --dist dist
node scripts/build-installers.mjs --dist dist --out dist-install
node scripts/build-installers.mjs --dist dist --only model-testing,test-port --out dist-install-standalone
node scripts/check-packages.mjs --dist dist --installers dist-install
CLAUDE_BIN=<claude> node scripts/check-installers.mjs --installers dist-install --dist dist --standalone dist-install-standalone
CLAUDE_BIN=<claude> CLAUDE_CONFIG_DIR=<empty dir> node scripts/check-install-parity.mjs \
  --dist dist --repo "$PWD" --sha "$(git rev-parse HEAD)"
CLAUDE_BIN=<claude> CLAUDE_CONFIG_DIR=<empty dir> node scripts/measure-install-paths.mjs \
  --repo "$PWD" --sha "$(git rev-parse HEAD)"
gitleaks git --redact --no-banner --verbose --exit-code 1 .
```

## Security properties

- `ci.yml`: `permissions: contents: read` at the top, no job overrides it, no token is written anywhere. `release.yml`: the same default at the top; only its `publish` job raises it (`contents: write`, `id-token: write`, `attestations: write`). `actions/checkout` runs with `persist-credentials: false`.
- No `pull_request_target`, no `workflow_run`. Workflow files only use `${{ }}` for trusted values (`github.sha`, `runner.temp`, `matrix.os`, `env`, `inputs`; in `release.yml` also `github.ref_name` and step and job outputs derived from the validated tag) and never inside a `run:` script; scripts read environment variables.
- Every third-party action is pinned to a commit SHA; the CLI, Node and gitleaks are exact versions, and the two downloaded artefacts (CLI tarballs, gitleaks) are verified before they run.
- Secret scan: the gitleaks action needs a licence for organisation repositories, so the job downloads the release binary instead. Findings are redacted in the log (`--redact`). A false positive is handled with a `.gitleaksignore` entry (fingerprint from the log), reviewed like code.
- `DISABLE_AUTOUPDATER`, `DISABLE_TELEMETRY`, `DISABLE_ERROR_REPORTING` and `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` are set for the CLI, so the version cannot change mid-run and nothing is sent.

## What the first runs showed

The workflow was written before it could run on GitHub. The first runs found three problems, all fixed, and the final run had all 10 jobs green:

- **`tar` on Windows read a drive letter as a host.** Git for Windows' GNU `tar` treats `C:\...` as `host:path`, so extracting an archive by absolute path failed. `extractTar` in `scripts/lib/common.mjs` now sends the archive on stdin and runs `tar` inside the destination directory, so no absolute path reaches it.
- **A `grep` pattern for CR was mangled by Git Bash,** so it matched every file. The check is now a Node byte check (`.github/scripts/find-cr.mjs`), and the `no-cr` rule of `check-packages` works on bytes too.
- **Some test assertions only hold on POSIX** (exec bit, symlinks, a newline in a file name, shebang stubs). They are skipped on Windows and the skip reason is printed.

`oldest-client` (2.1.215) and the `install-parity` jobs passed, so the `git-subdir` catalog and an install from a local `file://` git source both work on a clean runner. The catalog validation steps and the `dist-complete`, `dist-checksums` and `catalog-entries` rules were added after these runs; their first CI results are not recorded here yet.
