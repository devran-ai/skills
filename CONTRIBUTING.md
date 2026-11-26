# Contributing

Thank you for considering a contribution to the Devran skills repository. The repository is private and unreleased today; contributions will be accepted once it is public. This file describes how changes are made so that the rules are the same for everyone.

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem, follow [SECURITY.md](SECURITY.md) and do not open a public issue.

## Developer Certificate of Origin

Every commit must carry a sign-off. The sign-off certifies that you have the right to submit the change under the project license (Apache License, Version 2.0, see [LICENSE.txt](LICENSE.txt)) according to the Developer Certificate of Origin, version 1.1. The full text is at https://developercertificate.org/.

Add the sign-off with `git commit -s`, which appends a `Signed-off-by: Your Name <your.email@example.com>` trailer using your Git `user.name` and `user.email`. If you forgot it, amend with `git commit --amend -s` or rewrite the branch with `git rebase --signoff`. Maintainers check the sign-off during review; no automated check for it exists yet. A pull request with an unsigned commit is not merged.

## Workflow

1. Create a branch from `main`. Use a short, descriptive name.
2. Make one logical change per pull request.
3. Commit with a conventional message: `type(scope): description`, for example `docs(readme): ...`, `fix(scripts): ...` or `feat(plugins): ...`. Use the types `feat`, `fix`, `docs`, `test`, `ci`, `refactor` and `chore`. Mark a breaking change with `!` after the type or scope. End every commit with the DCO sign-off.
4. Open a pull request against `main` and describe what changed and why. CI runs on every pull request (see [docs/ci.md](docs/ci.md)) and must pass.
5. Address review comments with further commits on the same branch.

## Check your change locally

Node.js 22.2 or later is required for the scripts. They use only the standard library; there is nothing to install.

Build the packages from the current commit and check them:

```bash
node scripts/build-dist.mjs --out dist
node scripts/build-installers.mjs --dist dist --out dist-install
node scripts/check-packages.mjs --dist dist --installers dist-install
```

`build-dist.mjs` and `build-installers.mjs` package the committed state of `HEAD`, not your working tree. Commit before you build. `dist/` and `dist-install/` are ignored by Git; release ZIPs are never committed. Texts that ship in the install packages (installer scripts, README and guide sources) live in `installers/`; see [docs/packaging.md](docs/packaging.md#install-packages).

Run the unit tests one file at a time, each in its own process. Do not start the whole suite in one runner process. For example:

```bash
node --test --test-timeout=240000 tests/scripts/zip.test.mjs
```

Repeat for every file in `tests/scripts/`. [`.github/scripts/run-unit-tests.sh`](.github/scripts/run-unit-tests.sh) does this for all files (Bash).

Validate every plugin you touched with the Claude Code CLI:

```bash
claude plugin validate plugins/<plugin> --strict
```

The expected result is `Validation passed` and exit code 0. [docs/packaging.md](docs/packaging.md) describes the build, the checks and the install-parity check in detail.

## Versioning

- Each plugin and each skill has its own semantic version (`version` in `.claude-plugin/plugin.json`, `metadata.version` in `SKILL.md`).
- Any change to a skill, including documentation inside the skill folder, produces a new version of the plugin that ships it. Record the change in the plugin's `CHANGELOG.md` and, where the skill has its own version, in the skill's `CHANGELOG.md`.
- A fix always gets a new version. Never change what a published version contains, never replace a published release asset and never move or delete a tag under a published release (`<plugin>--v<version>`).
- A version-bump pull request leaves the `ref` in `.claude-plugin/marketplace.json` at the last published tag. Only the promotion pull request, after the release is published, moves it to the new tag (`catalog-entries` accepts an equal or lower version, never a higher one).
- Releases are made by the maintainers: a tag `<plugin>--v<version>` starts the release workflow, which creates a draft. The steps, the promotion pull request and the yank and backport rules are in [docs/maintenance.md](docs/maintenance.md). A release needs a `## <version>` section in the plugin's `CHANGELOG.md`.

## Names and trademarks

- Plugin, skill, folder, agent and command names must not contain a third-party trademark. Product names may appear in descriptions to say what a plugin works with.
- Keep the non-affiliation and trademark lines in `README.md` and in every `NOTICE.txt` accurate when you add a plugin or mention a new product.
- [docs/baseline.md](docs/baseline.md) records the former names and the identifiers that keep their names for compatibility.

## Data and content rules

- Do not commit credentials, tokens, client or customer data, personal data or paths from your own machine. Use placeholders in examples.
- A local, ignored `.privacy-terms.local` file can list terms that must never appear in the repository. `check-packages.mjs` reads it through `PRIVACY_TERMS_FILE`. Never commit that file.
- Write documentation, commit messages and issues in English.
- Keep documentation factual. State what a file or script does and what was verified. If something is not verified, say so.
- New or changed files must be LF-only; `.gitattributes` enforces this.

## License of contributions

Contributions are licensed under the Apache License, Version 2.0, as stated in the DCO sign-off. The copyright notice of the project is in [NOTICE.txt](NOTICE.txt).
