# Packaging

Release assets are built from one commit with Node (>= 22.2, standard library only; `zlib.crc32` first appears in 22.2.0). Each script checks the version at start and exits 2 with a clear message when Node is older. ZIPs are release assets: `dist/` is gitignored and nothing generated is ever committed.

| Script | Purpose |
|---|---|
| `scripts/build-dist.mjs` | Build plugin ZIPs, skill ZIPs and `SHA256SUMS.txt` from a commit |
| `scripts/check-packages.mjs` | Check the plugin tree at a commit and the built ZIPs |
| `scripts/check-install-parity.mjs` | Install from a local catalog into an empty config dir and compare with the ZIPs |
| `scripts/manifest.mjs` | Tree manifest and compare (used by the parity check) |

`scripts/manifest.mjs` exits 0 (equal or printed), 1 (trees differ, `--compare`) or 2 (usage or input error, including an `--exclude` that normalises to the empty path). Its output is written completely, also through a non-blocking pipe. In `--compare` mode its `excluded:` and `warning: exclude matched nothing:` messages end with ` [<root>]` naming the root they refer to.

Shared helpers are in `scripts/lib/`; unit tests are in `tests/scripts/`.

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

## Check

```
node scripts/check-packages.mjs [--dist <dir>] [--commit <rev>]
PRIVACY_TERMS_FILE=<file> node scripts/check-packages.mjs --dist <dir>
```

Each rule prints PASS, FAIL (with the offending paths) or UNCHECKED; the exit code is non-zero on any FAIL.

| Rule | Checks |
|---|---|
| `skill-frontmatter` | SKILL.md frontmatter keys of the upload-capable skills (tree and skill ZIPs) are within `name, description, license, compatibility, metadata, allowed-tools` |
| `no-aidd-skill-zip` | No skill-style `aidd-orchestrator` ZIP exists (the plugin ZIP is allowed) |
| `zip-root` | Every entry of every ZIP sits under one root folder named after the package (`<plugin>/` or `<skill>/`, derived from the ZIP file name), not only the first entry |
| `license-in-zips` | `LICENSE.txt` at the expected root folder of every ZIP |
| `notice-in-zips` | `NOTICE.txt` at the expected root folder of every ZIP |
| `no-cr` | No CR byte in any text file under `plugins/` (tree and ZIP contents). A file is binary when a NUL byte occurs in its first 8 KiB; binary files are skipped and every skipped path is listed in the rule note |
| `path-budget` | Estimated Windows install path + 40 < 260 for every file |
| `privacy-terms` | No term from `PRIVACY_TERMS_FILE` in tree, paths or ZIPs (files decoded as UTF-8, NFC and NFD forms compared, plus a raw-byte scan for the term's UTF-8 bytes, so non-ASCII terms match; literals also match the Turkish dotted and dotless I, e.g. `İstanbul` finds `ISTANBUL`); prints `file:line:term` or `file:line:re:pattern`, never the line. Unset: `UNCHECKED privacy terms: no term file`, not a failure |

The privacy term list is never committed; `.privacy-terms.local` is gitignored for local use. Syntax, one entry per line:

- `# ...` comment and blank lines are ignored.
- A line starting with `re:` is a case-sensitive JavaScript regular expression (no flags). It is taken verbatim up to the line ending: trailing spaces are part of the pattern (only whitespace before `re:` is dropped). It is tested on each line of every file and path, e.g. `re:local_[0-9a-f]{8}`.
- Any other line is a literal, case-insensitive term. A literal that must start with `re:` is not expressible; use a regex.
- An invalid regular expression is a usage error: the check exits 2 and names the line number, not the pattern.

Known state: every plugin root has a `NOTICE.txt` (T-07), so `notice-in-zips` passes; the skill ZIPs carry their own. The temporary `--expect-fail notice-in-zips` flag is removed from CI (docs/ci.md).

### Path budget (UNCHECKED until T-06)

The rule uses `C:\Users\<20 chars>\.claude\plugins\cache\devran\<plugin>\<version>\<relpath>` (constant `WINDOWS_PATH_PREFIX_TEMPLATE` in `scripts/lib/checks.mjs`) plus a 40-character margin, against a limit of 260. This prefix is an estimate. It has not been measured: the Windows CI job (T-06) must measure the real install prefix and replace the constant. Until then the rule's PASS is only as good as the estimate. Longest estimated path at T-05: 142 characters (`aidd-orchestrator/.../agents/security-reviewer.md`).

## Install parity

```
CLAUDE_BIN=<path to claude> node scripts/check-install-parity.mjs \
  --dist <dir> --repo <path> --sha <40-char commit> [--plugin <name>]... [--keep]
```

`CLAUDE_BIN` defaults to `claude`. The script:

1. Makes a throwaway clone of `--repo` in a temp dir and tags `<plugin>--v<version>` at `--sha` inside the clone only.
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
- Known conservative behaviour: extra indented lines after `Error:` (for example Note, Scope or Read-from lines) end up in the error text. That can only turn UNCHECKED into FAIL, never hide an error. The accepted installer hint is pinned to the declared dependency (`run claude plugin install <name>@<marketplace>`, then optionally `or check that its marketplace is added`).
- A write error that escapes `scripts/manifest.mjs` (EAGAIN after the retry limit, EPIPE) exits 2, never 1.
- The decision is the pure function `decidePlugin` in `scripts/lib/parity.mjs`, covered by unit tests.

### casework and its dependency

`casework` depends on `infinity-authoring` from Pega's marketplace (`allowCrossMarketplaceDependenciesOn: ["Pega"]` in the catalog). No external marketplace is added and nothing is fetched from the network. Observed result: `plugin install casework@devran` exits 0 and its installed files match the plugin ZIP and the casework skill ZIP (parity PASS for files and `gitCommitSha`), but `plugin list` shows the plugin as failed to load, with the error `Dependency "infinity-authoring@Pega" is not installed`. Under the classification above this is `UNCHECKED load (external dependency)` with exit 0: the runtime behaviour of casework is not verified by this check. No `.in_use` dir was observed for it, unlike the plugins that load.

## Catalog (`.claude-plugin/marketplace.json`)

The repository root holds the marketplace catalog `devran`: six entries, each with `name`, `description` and `source` = `{"source": "git-subdir", "url": "https://github.com/devran-ai/skills.git", "path": "plugins/<name>", "ref": "<name>--v<version>"}`. There is no `version` field (the version comes from `plugin.json`) and, deliberately, no `sha` yet. `allowCrossMarketplaceDependenciesOn: ["Pega"]` covers the `infinity-authoring` dependency of `casework`.

- **Not installable yet.** The `ref` tags (`casework--v1.0.5`, ...) do not exist until the first release is built and tagged. Until then `claude plugin marketplace add devran-ai/skills` followed by an install cannot resolve them. This is expected.
- **The promotion PR adds the `sha`.** After the release is built and checked, the promotion change (T-12) adds a 40-character `sha` to every entry (the commit the tag points to) so that the installed code is pinned, and the tags are created with `claude plugin tag`. The catalog's refs are updated only through that PR.
- **Validation.** `claude plugin validate <repo root>` and `claude plugin validate <repo root> --strict` check the catalog (T-07: both exit 0 with Claude Code 2.1.326). `check-install-parity.mjs` does not read this file: it writes its own throwaway catalog with a `file://` clone and pinned `sha`.
- **Versions.** When a plugin version changes, change its `ref` in the same commit (the tag name is `<name>--v<version>`).

## Tag experiment: `claude plugin tag --dry-run` without `version`

Run in a throwaway clone (never in the real repo): the catalog entry for `tosca-companion` has a `git-subdir` source and no `version` field.

```
claude plugin validate .                      -> exit 0 (one warning: no marketplace description)
cd plugins/tosca-companion
claude plugin tag --dry-run                   -> exit 1  (catalog file was uncommitted)
  Uncommitted changes affecting this release - commit them first ... (or use --force)
git add/commit the catalog in the clone
claude plugin tag --dry-run                   -> exit 0
  Plugin:  tosca-companion
  Version: 1.0.3 (from plugin.json)
  Marketplace entry: plugins[0] in <clone>/.claude-plugin/marketplace.json
  Tag:     tosca-companion--v1.0.3
  Dry run - would create tag tosca-companion--v1.0.3 at HEAD
    git tag -a tosca-companion--v1.0.3 -m "tosca-companion 1.0.3"
    git push origin refs/tags/tosca-companion--v1.0.3
```

`claude plugin tag` works with a catalog that has no `version` field: it reads the version from `plugin.json`, finds the enclosing marketplace entry, and requires a clean working tree (`--force` skips that). The same command also works from the clone root as `claude plugin tag --dry-run plugins/tosca-companion` and for `aidd-orchestrator` (no catalog entry there, so no entry line is printed). No tag was created (`git tag` stayed empty). Because the tool derives `{name}--v{version}` itself, no fallback is needed. If a later Claude Code version stops working without `version`, the fallback is `git tag -a <plugin>--v<version>` plus a CI check that the tag version equals `plugin.json`.

## Tests

Unit tests use `node:test` with synthetic fixtures under temp dirs; they never run an install and never start the test runner from a test. Run one file at a time with a timeout:

```
timeout 240 node --test tests/scripts/zip.test.mjs
timeout 240 node --test tests/scripts/build.test.mjs
timeout 240 node --test tests/scripts/check-packages.test.mjs
timeout 240 node --test tests/scripts/parity.test.mjs
```
