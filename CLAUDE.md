# Devran skills

Claude Code plugins and agent skills, and the plugin marketplace `devran`. Private and pre-release.

## Commands

Node.js 22.2 or later. The scripts use only the standard library, so there is nothing to install.

- Unit tests (all): `bash .github/scripts/run-unit-tests.sh`
- Unit test (one file): `node --test --test-timeout=240000 tests/scripts/zip.test.mjs`
- Plugin tests: `node tests/run-plugin-tests.mjs` (full Playwright mode: `PLUGIN_TESTS_FULL=1`)
- Validate a plugin: `claude plugin validate plugins/<plugin> --strict`
- Validate the catalog: `claude plugin validate . --strict`
- Build: `node scripts/build-dist.mjs --out dist`
- Build installers: `node scripts/build-installers.mjs --dist dist --out dist-install`
- Package checks: `node scripts/check-packages.mjs --dist dist --installers dist-install`
- Line endings: `bash .github/scripts/check-checkout.sh`

## Layout

- `plugins/<name>/` — one plugin each; CI expects exactly seven
- `.claude-plugin/marketplace.json` — marketplace catalog
- `installers/` — sources of text shipped in the install packages
- `docs/ci.md`, `docs/packaging.md`, `docs/maintenance.md` — CI, build and release rules

## Conventions

- Work on a branch from `main`; one logical change per pull request.
- Commit as `type(scope): description` and sign off with `git commit -s` (DCO).
- Any change inside a skill folder, docs included, needs a new plugin version and a `CHANGELOG.md` entry.
- LF line endings only. English only. State what was verified and what was not.
- No credentials, personal or customer data, or paths from your own machine.
- No third-party trademarks in plugin, skill, folder, agent or command names.

## Gotchas

- `build-dist.mjs` and `build-installers.mjs` package the committed `HEAD`, not the working tree.
- Run unit test files one per process, never the whole suite in one runner.
- A version-bump pull request leaves the marketplace `ref` at the last published tag; only the promotion pull request moves it.
- Never change a published version, release asset or tag.
- Release tags, publishing, yanking and promotion merges each need the owner's explicit yes (`docs/maintenance.md`).

## Workflow

- Tasks are tracked in `docs/tasks/LEDGER.md` and managed by `/aidd-orchestrator`.
