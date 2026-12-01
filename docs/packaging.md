# Packaging

Release assets are built from one commit with Node (>= 22.2, standard library only; `zlib.crc32` first appears in 22.2.0). Each script checks the version at start and exits 2 with a clear message when Node is older. ZIPs are release assets: `dist/` is gitignored and nothing generated is ever committed.

| Script | Purpose |
|---|---|
| `scripts/build-dist.mjs` | Build plugin ZIPs, skill ZIPs and `SHA256SUMS.txt` from a commit |
| `scripts/build-installers.mjs` | Build the install packages (`<name>-install/`, `<name>-install.zip`, `devran-install.zip`, `skills/`) from a commit and the ZIPs in `dist/` |
| `scripts/check-packages.mjs` | Check the plugin tree and the marketplace catalog at a commit, the built ZIPs in `dist/` and, with `--installers`, the install packages |
| `scripts/check-installers.mjs` | Run the built install packages for real in an isolated Claude config dir and DEST (CI job `installer`) |
| `scripts/check-install-parity.mjs` | Install from a local catalog into an empty config dir and compare with the ZIPs |
| `scripts/measure-install-paths.mjs` | Install every plugin into the default config dir of a throwaway runner and measure the real path lengths (Windows path budget, docs/ci.md) |
| `scripts/manifest.mjs` | Tree manifest and compare (used by the parity check) |
| `scripts/release-plan.mjs` | Plan the release of one plugin tag: parse the tag, check the version, list the assets, write the release notes (see Release below) |

`scripts/manifest.mjs` exits 0 (equal or printed), 1 (trees differ, `--compare`) or 2 (usage or input error, including an `--exclude` that normalises to the empty path). Its output is written completely, also through a non-blocking pipe. In `--compare` mode its `excluded:` and `warning: exclude matched nothing:` messages end with ` [<root>]` naming the root they refer to.

Shared helpers are in `scripts/lib/`; unit tests are in `tests/scripts/`. `build-dist.mjs` and `build-installers.mjs` exit 0 (built), 1 (build or git error) or 2 (usage error: unknown argument, missing value). `check-packages.mjs` exits 0 (no FAIL), 1 (a FAIL) or 2 (usage or input error). `check-installers.mjs` exits 0 (every scenario passed), 1 (a scenario failed) or 2 (usage error).

## Build

```
node scripts/build-dist.mjs [--commit <rev>] [--out <dir>] [--repo <dir>]
```

Defaults: `HEAD`, `dist/`, current directory. The commit is exported with `git -c core.autocrlf=false archive <rev> plugins/` into a temp dir; the working tree is never packaged. `--out` must be empty or hold only earlier build output (`*.zip`, `SHA256SUMS.txt`), which is replaced.

Outputs:

- `<plugin>-<version>.zip` for every plugin under `plugins/`. Version comes from `.claude-plugin/plugin.json`. Root entry `<plugin>/` holds the plugin tree; `LICENSE.txt` and `NOTICE.txt` are included when they are in the tree (their absence is the checker's job).
- `<skill>-v<version>-lts.zip` for the upload-capable skills only: `casework`, `model-testing`, `author-voice`, `wiki-pages`. Root entry `<skill>/` holds `plugins/<plugin>/skills/<skill>/`. Version comes from `SKILL.md` `metadata.version`. `aidd-orchestrator` is Claude Code only and never gets a skill ZIP (the constant lives in `scripts/lib/common.mjs`).
- `SHA256SUMS.txt`, sorted by file name, `sha256  filename`.

Determinism: entries sorted by UTF-8 bytes, explicit directory entries, every timestamp is the commit's committer date in UTC (DOS format, 2-second resolution), Unix mode in the external attributes (exec bit kept, otherwise 0644/0755), deflate level 9, no extra fields. Two builds of one commit give identical bytes. The compressed bytes depend on the zlib inside Node, so compare checksums only between builds made with the same Node build; CI should pin the Node version. Symlinks are rejected.

## Install packages

```
node scripts/build-installers.mjs [--commit <rev>] [--repo <dir>] [--dist <dir>] [--out <dir>] [--only <a,b>]
```

Defaults: `HEAD`, current directory, `dist-install/` (gitignored). The sources are exported from the commit with `git archive <rev> plugins/ installers/`. With `--dist <dir>` (the release workflow and CI) the plugin and skill ZIPs inside the packages are the ones `build-dist` wrote there, so they are byte-identical to the released ZIPs. Without `--dist` the ZIPs are built from the commit first, so **one command builds everything**, including the combined `devran-install.zip` that is not a release asset:

```
node scripts/build-installers.mjs --out dist-install
```

It is a separate script, not an option of `build-dist`: `build-dist` has one input (`plugins/`) and one kind of output that `dist-complete` pins to an exact file list, and the install packages need other inputs (`installers/`, the ZIPs) and write folders as well as ZIPs. The script reuses `scripts/lib/zip.mjs`, `common.mjs` and `build.mjs`. `--out` must be empty or hold only earlier output of this script.

**Standalone build (`--only`).** `--only model-testing,test-port` writes one package per named plugin and nothing else: no combined package, no `skills/` folder, no start-here README. The installers list only the named plugins, and the README, the guide and the changelog copy name no other plugin, no `devran-install` and no count of the whole set (`scripts/lib/standalone.mjs`; the build stops if a text still does). The catalogue folder is still read from disk, so a machine whose `devran` catalogue holds other plugins keeps them on install and loses them all on `--uninstall`, as before. The packages are not what a release builds: their bytes, and the installer scripts inside them, differ from the released packages, so they carry no release checksum and are not covered by the release workflow. The text inside the plugin and skill ZIPs is not touched. Use it for a distribution that must show only some plugins. Tests: `tests/scripts/installers.test.mjs` (real installer sources, every plugin alone and one pair).

Output (flat, one folder per package):

| Path | Content |
|---|---|
| `<plugin>-install/`, `<plugin>-install.zip` | The plugin ZIP, the four installers, `README.txt`, `SHA256SUMS.txt` (for the plugin ZIP), `guides/<plugin>-user-guide.md`, `guides/CHANGELOG.md` |
| `devran-install/`, `devran-install.zip` | The seven plugin ZIPs, the four installers, `README.txt`, `SHA256SUMS.txt`, one guide per plugin, `guides/devran-user-guide.md`, `guides/CHANGELOG.md` |
| `skills/` | The skill ZIPs for claude.ai uploads, `SHA256SUMS.txt`, the skill flavour of the four guides and of `devran-user-guide.md` (a folder only, no ZIP) |
| `README.txt`, `SHA256SUMS.txt` | Start-here text; checksums of the seven `*-install.zip` files |

Sources, all in the repository (single sources, nothing copied by hand):

| Source | Feeds |
|---|---|
| `installers/install.sh`, `install-mac.command`, `install.ps1`, `install-windows.cmd` | One copy, shipped into every package. Behaviour is documented in the scripts' header comments and in [installation.md](installation.md#installer-packages) |
| `installers/packages.json` | Per plugin: summary line, earlier plugin name, minimum Claude Code version, extra requirements. The builder fails when a plugin has no entry or an entry names no plugin |
| `installers/readme/plugin.txt`, `combined.txt`, `start-here.txt` | The three `README.txt` texts. One template serves all seven per-plugin packages |
| `installers/guides/<plugin>-user-guide.md`, `devran-user-guide.md` | One guide source per plugin and one for the combined guide. The plugin guides and the skill guides differ only in the install part, so each source holds one marked part per channel (`combined`, `single`, `skill`) instead of three near-identical copies |
| `plugins/<plugin>/CHANGELOG.md` | `guides/CHANGELOG.md` of the package; the combined package concatenates the seven in plugin order |
| `plugin.json`, `SKILL.md` | Versions, the start command and the skill ZIP name in the texts, so a guide cannot name a stale version |

Template syntax (`scripts/lib/template.mjs`): a line `{{#if combined,single}}` ... `{{/if}}` keeps its block when any listed flag is set (`!flag` negates); `{{token}}` or `{{token:<plugin>}}` is replaced by a value (`version`, `skill_version`, `skill_zip`, `cmd`, ...). An unknown token, an unclosed block or a leftover `{{` stops the build with the file and line.

Determinism: the same commit and the same ZIPs give the same bytes (entries sorted, explicit directory entries, every timestamp the commit's committer date, fixed deflate level). Check it by building twice and comparing, as for `dist/`.

Line endings are explicit, and do not depend on `core.autocrlf`:

- Sources are LF in the repository (`.gitattributes` pins `installers/` to `eol=lf`; `check-checkout.sh` fails on CR under `installers/`).
- The builder reads every source as LF text and writes every text file with LF, except `install-windows.cmd`, which is written with CRLF so `cmd.exe` runs it reliably. `.sh` and `.command` keep the exec bit in the ZIPs (mode 755, everything else 644).
- `install.ps1` and `install-windows.cmd` must stay ASCII: Windows PowerShell 5.1 reads a script without a byte order mark as ANSI. The builder refuses a non-ASCII character in them.
- The plugin lists in `install.sh` (`ALL=`) and `install.ps1` (`$all`) must equal the folders under `plugins/`; the builder refuses a difference.

## Check

```
node scripts/check-packages.mjs [--dist <dir>] [--commit <rev>] [--repo <dir>] [--tree <dir>] [--installers <dir>] [--expect-fail <rule>]...
PRIVACY_TERMS_FILE=<file> node scripts/check-packages.mjs --dist <dir>
```

Defaults: `dist/`, `HEAD`, current directory. The commit is exported with `git archive` (`plugins/` and `.claude-plugin/marketplace.json`; a commit without the catalog is reported by the `catalog-entries` rule, not as a git error). `--tree <dir>` checks a directory that holds `plugins/` and `.claude-plugin/marketplace.json` instead of a commit; `--tree` together with `--commit` is a usage error (exit 2). `--installers <dir>` also checks the output of `build-installers` (the `install-*` rules below; the tree or commit then also needs `installers/`). `--expect-fail` is explained in docs/ci.md and covers the first table only.

Each rule prints PASS, FAIL (with the offending paths) or UNCHECKED; the exit code is non-zero on any FAIL.

| Rule | Checks |
|---|---|
| `skill-frontmatter` | SKILL.md frontmatter keys of the upload-capable skills (tree and skill ZIPs) are within `name, description, license, compatibility, metadata, allowed-tools` |
| `no-aidd-skill-zip` | No skill-style ZIP exists for a Claude-Code-only skill (`aidd-orchestrator`, `production-readiness`; the plugin ZIP is allowed). The rule keeps its original id |
| `zip-root` | Every entry of every ZIP sits under one root folder named after the package (`<plugin>/` or `<skill>/`, derived from the ZIP file name), not only the first entry |
| `license-in-zips` | `LICENSE.txt` at the expected root folder of every ZIP |
| `notice-in-zips` | `NOTICE.txt` at the expected root folder of every ZIP |
| `dist-complete` | `--dist` holds exactly one plugin ZIP per plugin (`<plugin>-<version>.zip`) and one skill ZIP per upload-capable skill (`<skill>-v<version>-lts.zip`) at the versions in the tree, plus `SHA256SUMS.txt`. A missing file is `missing <name>`, any other file is `unexpected <name>`. A missing `--dist` directory is FAIL |
| `dist-checksums` | Every `SHA256SUMS.txt` line is `<64 lowercase hex>  <ZIP name>`, names each ZIP once, and matches the SHA-256 of that file's bytes; every ZIP in `--dist` is listed. A missing or empty `SHA256SUMS.txt` is FAIL |
| `catalog-entries` | `.claude-plugin/marketplace.json` has the marketplace name `devran` and exactly one entry per `plugins/<name>` folder; each entry's `source` is `git-subdir` with `url` `https://github.com/devran-ai/skills.git`, `path` `plugins/<name>` and `ref` `<name>--v<major>.<minor>.<patch>` (never a test suffix) whose version is equal to or lower than the `plugin.json` version (numeric compare); no `version` field on the entry; `source.sha` absent or 40 lowercase hex characters equal to the commit that `refs/tags/<ref>` points to in the repository (checked with `git rev-parse`; a missing tag is FAIL) |
| `no-cr` | No CR byte in any text file under `plugins/` (tree and ZIP contents). A file is binary when a NUL byte occurs in its first 8 KiB; binary files are skipped and every skipped path is listed in the rule note |
| `path-budget` | Estimated Windows install path (20-character user name) + 40 < 260 for every file |
| `privacy-terms` | No term from `PRIVACY_TERMS_FILE` in tree, paths or ZIPs (files decoded as UTF-8, NFC and NFD forms compared, plus a raw-byte scan for the term's UTF-8 bytes, so non-ASCII terms match; literals also match the Turkish dotted and dotless I, e.g. `İstanbul` finds `ISTANBUL`); prints `file:line:term` or `file:line:re:pattern`, never the line. Unset: `UNCHECKED privacy terms: no term file`, not a failure |

Install package rules (only with `--installers`; the expectations are written out in `scripts/lib/installer-checks.mjs` and do not call the builder):

| Rule | Checks |
|---|---|
| `install-files` | The output holds exactly the expected folders, ZIPs and files (`missing X` / `unexpected X`), and each `*-install.zip` holds the same files as its folder, all under its root folder |
| `install-zips` | ZIP content equals the folder byte for byte; the plugin and skill ZIPs inside equal the ones in `--dist`; mode 755 only on `.sh` and `.command`, 644 elsewhere |
| `install-checksums` | `SHA256SUMS.txt` of every package and of the output: every line true, every ZIP listed once |
| `install-scripts` | The installers equal `installers/` (after the line-ending policy) and each `guides/CHANGELOG.md` equals its `plugins/<name>/CHANGELOG.md`, in folders and ZIPs |
| `install-eol` | No CR byte in any text file, except `install-windows.cmd`, which must be CRLF on every line |
| `install-markers` | No `{{` or `}}` left in a `README.txt` or a guide |

`privacy-terms` also scans `installers/` in the tree.

The privacy term list is never committed; `.privacy-terms.local` is gitignored for local use. Syntax, one entry per line:

- `# ...` comment and blank lines are ignored.
- A line starting with `re:` is a case-sensitive JavaScript regular expression (no flags). It is taken verbatim up to the line ending: trailing spaces are part of the pattern (only whitespace before `re:` is dropped). It is tested on each line of every file and path, e.g. `re:local_[0-9a-f]{8}`.
- Any other line is a literal, case-insensitive term. A literal that must start with `re:` is not expressible; use a regex.
- An invalid regular expression is a usage error: the check exits 2 and names the line number, not the pattern.

Known state: every plugin root has a `NOTICE.txt`, so `notice-in-zips` passes; the skill ZIPs carry their own. CI runs `check-packages` without `--expect-fail` (docs/ci.md).

### Path budget

Rule: for every file under `plugins/`, the estimated install path `C:\Users\<20 chars>\.claude\plugins\cache\devran\<plugin>\<version>\<relpath>` (constant `WINDOWS_PATH_PREFIX_TEMPLATE` in `scripts/lib/checks.mjs`) plus a 40-character margin must stay below the Windows limit of 260. The 20-character user name is deliberately longer than a CI runner's, so the estimate is conservative.

The real install prefix is measured in CI by the `windows-path-budget` job (`scripts/measure-install-paths.mjs`, docs/ci.md); it applies the same limit and margin (the constants are shared, `scripts/lib/pathmeasure.mjs` imports them) and prints the measured values in the job summary. This document therefore carries no measured number: it would go stale with the next file added. The job also fails when a plugin that installed with exit 0 left no `cache/devran/<plugin>` directory, because nothing would have been measured for it.

## Install parity

```
CLAUDE_BIN=<path to claude> node scripts/check-install-parity.mjs \
  --dist <dir> --repo <path> --sha <40-char commit> [--plugin <name>]... [--keep] [--tmp <dir>]
```

`CLAUDE_BIN` defaults to `claude`. `--tmp <dir>` is where the throwaway work dir is created (default: the system temp dir). The script:

1. Makes a throwaway clone of `--repo` in a temp dir and tags `<plugin>--v<version>` at `--sha` inside the clone only. The tags are annotated with signing switched off and an explicit identity (`-c tag.gpgSign=false -c user.name=... -c user.email=...`), so the caller's git config cannot change the result.
2. Writes a catalog `<tmp>/catalog/.claude-plugin/marketplace.json` named `devran`: one entry per plugin, `source` = `git-subdir` with `url` (file URL of the clone), `path` = `plugins/<plugin>`, `ref` (the tag) and `sha`; no `version` field. `allowCrossMarketplaceDependenciesOn` is derived from plugin dependencies. It runs `claude plugin validate` on the catalog.
3. Uses a fresh empty `CLAUDE_CONFIG_DIR`, runs `marketplace add <catalog dir>` and `plugin install <plugin>@devran`.
4. Compares `<config>/plugins/cache/devran/<plugin>/<version>/` with the unzipped plugin ZIP using `scripts/manifest.mjs`. The allowed-differences list is the constant `ALLOWED_DIFFERENCES` in `scripts/lib/parity.mjs`, currently only `.in_use` (an empty dir the installer adds); every excluded path is printed. The exec bit is compared on macOS and Linux only.
5. Requires `installed_plugins.json` `gitCommitSha` to equal `--sha`.
6. Requires each skill ZIP's `<skill>/` to equal `skills/<skill>/` inside the installed plugin.
7. Runs `claude plugin list` and records load status.
8. Hashes the caller's real config before and after (`$CLAUDE_CONFIG_DIR` of the caller when set, else `~/.claude`): `plugins/installed_plugins.json`, `plugins/known_marketplaces.json` and `settings.json` (a missing file is recorded as `missing`), and fails if any changed.

Other rules: a non-zero exit of `claude --version` is FAIL (exit 2); an empty plugin list (nothing discovered or selected) is FAIL with a non-zero exit, never a pass; the skill ZIP is picked by exact name `<skill>-v<installed SKILL.md metadata.version>-lts.zip`, and a missing file is FAIL.

Only `plugin validate`, `plugin marketplace add`, `plugin install`, `plugin list` and `--version` are used, so no model is called. Every install starts from an empty config dir because the installer reuses cached version dirs. A local `file://` catalog URL is rejected by `marketplace add` (`Invalid marketplace source format. Try: owner/repo, https://..., or ./path`, exit 1); the catalog is registered as a directory, and only the plugin `source` uses a file URL.

### Catalog schema findings (Claude Code 2.1.326)

- `git-subdir` with a `file://` `url`, `path`, `ref` and `sha` validates and installs. Catalog entries need no `version`; the version is read from `plugin.json` and the install is recorded under `<version>`.
- The installer records `gitCommitSha` = the pinned `sha` in `installed_plugins.json`.
- The installed tree is a copy of the subdirectory only (no `.git`).

### Failure classification

- Any failure at install stage (`plugin install` exit non-zero, catalog validation, marketplace add) is FAIL and the exit code is non-zero. It is never UNCHECKED, whatever the output says.
- A parity difference or a compare error (`manifest.mjs` exit 1 or 2, a missing directory) is FAIL.
- After a successful install, `claude plugin list` gives the load status. Only one case is UNCHECKED: the load error says `Dependency "<name>@<marketplace>" is not installed` for a dependency that the plugin's `plugin.json` declares and whose marketplace is not `devran`. Every error in the load output must be accounted for by such a message (the installer's trailing "run claude plugin install ..." hint belongs to it, and the full error text is parsed: every `Error:` line is appended, and any non-empty line after it is a continuation, indented or not); any additional error makes it FAIL. Anything else that fails to load is FAIL, including a generic error that merely mentions dependencies and a missing `devran`-internal dependency (a dependency without a marketplace counts as internal).
- A plugin whose `plugin list` status says enabled but which still reports an `Error:` is FAIL: an error is never a pass.
- Known conservative behaviour: extra indented lines after `Error:` (for example Note, Scope or Read-from lines) end up in the error text. That can only turn UNCHECKED into FAIL, never hide an error. The accepted installer hint is pinned to the declared dependency (`run claude plugin install <name>@<marketplace>`, then optionally `or check that its marketplace is added`).
- A write error that escapes `scripts/manifest.mjs` (EAGAIN after the retry limit, EPIPE) exits 2, never 1.
- The decision is the pure function `decidePlugin` in `scripts/lib/parity.mjs`, covered by unit tests.

### casework and its dependency

`casework` depends on `infinity-authoring` from Pega's marketplace (`allowCrossMarketplaceDependenciesOn: ["Pega"]` in the catalog). No external marketplace is added and nothing is fetched from the network. Observed result: `plugin install casework@devran` exits 0 and its installed files match the plugin ZIP and the casework skill ZIP (parity PASS for files and `gitCommitSha`), but `plugin list` shows the plugin as failed to load, with the error `Dependency "infinity-authoring@Pega" is not installed`. Under the classification above this is `UNCHECKED load (external dependency)` with exit 0: the runtime behaviour of casework is not verified by this check. No `.in_use` dir was observed for it, unlike the plugins that load.

## Catalog (`.claude-plugin/marketplace.json`)

The repository root holds the marketplace catalog `devran`: seven entries, each with `name`, `description` and `source` = `{"source": "git-subdir", "url": "https://github.com/devran-ai/skills.git", "path": "plugins/<name>", "ref": "<name>--v<version>"}`. There is no `version` field (the version comes from `plugin.json`) and, deliberately, no `sha` yet. `allowCrossMarketplaceDependenciesOn: ["Pega"]` covers the `infinity-authoring` dependency of `casework`.

- **Not installable yet.** The `ref` tags (`casework--v1.0.8`, ...) do not exist until the first release is built and tagged. Until then `claude plugin marketplace add devran-ai/skills` followed by an install cannot resolve them. This is expected.
- **The promotion PR adds the `sha`.** After the release is built and checked, the promotion step adds a 40-character `sha` to every entry (the commit the tag points to) so that the installed code is pinned. The client installs the `sha`, not the tag, so `catalog-entries` fails when the `sha` differs from the tag's commit or the tag is not in the checkout. The tags are pushed by hand and built by the release workflow ([maintenance.md](maintenance.md)); the promotion procedure is there too. The catalog's refs are updated only through that PR.
- **Validation.** `claude plugin validate . --strict` (from the repository root) checks the catalog; it exits 0 with Claude Code 2.1.326 and runs in the `checks` and `oldest-client` CI jobs. The `catalog-entries` rule of `check-packages` checks what the CLI cannot: that the entries match the `plugins/` folders and their `plugin.json` versions. `check-install-parity.mjs` does not read this file: it writes its own throwaway catalog with a `file://` clone and pinned `sha`.
- **Versions.** The `ref` names a published tag, except in the first-release exception of each plugin ([maintenance.md](maintenance.md)); it may lag behind `plugin.json` and is never higher (`catalog-entries` fails on a higher version, on a test tag and on any other pattern). A version-bump pull request leaves the `ref` alone. Only the promotion pull request, after the owner published the release, moves the `ref` to the new tag and adds the `sha`; a yank moves it back to an older tag ([maintenance.md](maintenance.md)).

## Tag experiment: `claude plugin tag --dry-run` without `version`

Run in a throwaway clone of the committed repository (never in the real repo), Claude Code 2.1.326: the catalog entry for `model-testing` has a `git-subdir` source and no `version` field (this is the real `.claude-plugin/marketplace.json`).

```
claude plugin validate . --strict             -> exit 0
claude plugin tag --dry-run plugins/model-testing   -> exit 0
  Plugin:  model-testing
  Version: 1.0.4 (from plugin.json)
  Marketplace entry: plugins[1] in <clone>/.claude-plugin/marketplace.json
  Tag:     model-testing--v1.0.4
  Dry run - would create tag model-testing--v1.0.4 at HEAD in <clone>
    git -C <clone> tag -a model-testing--v1.0.4 -m "model-testing 1.0.4"
    git -C <clone> push origin refs/tags/model-testing--v1.0.4
```

`claude plugin tag` works with a catalog that has no `version` field: it reads the version from `plugin.json`, finds the enclosing marketplace entry, and requires a clean working tree (`--force` skips that; an uncommitted catalog edit stops it). No tag was created (`git tag` stayed empty). Because the tool derives `{name}--v{version}` itself, no fallback is needed. If a later Claude Code version stops working without `version`, the fallback is `git tag -a <plugin>--v<version>` plus a CI check that the tag version equals `plugin.json`.

## Release

A release is one plugin at one version, built by `.github/workflows/release.yml` when a tag `<plugin>--v<version>` is pushed. `scripts/release-plan.mjs` is the tag logic:

```
node scripts/release-plan.mjs --tag <plugin>--v<version>[-test.<n>] [--repo <dir>] [--commit <rev>] [--notes <file>] [--github-output <file>]
```

It reads the files at the commit (default: the tag), never the working tree. It checks that the plugin exists, that the tag's version equals `plugin.json`, and that `CHANGELOG.md` has a non-empty section `## <version> ...`. It prints the plan as JSON (tag, plugin, version, `is_test`, commit, title, asset names): the plugin ZIP, the ZIP of each upload-capable skill the plugin ships (named exactly as `build-dist` names them) and, when the commit has `installers/`, the plugin's install package `<plugin>-install.zip` (built by `build-installers`; the plan's `install_package` output tells the workflow; the combined `devran-install.zip` is not a release asset). `--notes` writes the CHANGELOG section as release notes; for a test tag the notes start with "Test release, do not publish". `--github-output` appends the plan as `key=value` lines for a workflow step. Exit codes: 0 planned, 1 a release check failed, 2 usage error (including a malformed tag).

The procedures around it (release, dry run with a test tag, promotion pull request, yank, LTS backport, company snapshot) and the format of `release/catalog.json` are in [maintenance.md](maintenance.md); the workflow is described in [ci.md](ci.md#release-workflow). Release ZIPs are workflow outputs and release assets only; they are never committed.

## Tests

Unit tests use `node:test` with synthetic fixtures under temp dirs; they never run a real install and never start the test runner from a test. Tests that need a symlink, a shebang script or the exec bit skip on Windows and print the reason. Run one file at a time with a timeout:

```
timeout 240 node --test tests/scripts/zip.test.mjs
timeout 240 node --test tests/scripts/build.test.mjs
timeout 240 node --test tests/scripts/check-packages.test.mjs
timeout 240 node --test tests/scripts/parity.test.mjs
timeout 240 node --test tests/scripts/manifest.test.mjs
timeout 240 node --test tests/scripts/pathmeasure.test.mjs
timeout 240 node --test tests/scripts/release-plan.test.mjs
timeout 240 node --test tests/scripts/template.test.mjs
timeout 240 node --test tests/scripts/installers.test.mjs
timeout 240 node --test tests/scripts/installer-checks.test.mjs
```

CI runs the same files one process each (`.github/scripts/run-unit-tests.sh`).
