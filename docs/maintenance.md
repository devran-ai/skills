# Maintenance

How releases are made, promoted, withdrawn and backported. Each procedure is a checklist: one action per step. The build and checks are in [packaging.md](packaging.md), the CI jobs in [ci.md](ci.md).

## Rules that never bend

- A published tag or release is never moved or deleted. A fix always gets a new version.
- Published assets are never replaced. The assets of a release are its ZIPs and `SHA256SUMS.txt`; ZIPs are never committed to the repository.
- The catalog never references a draft release, a missing asset or a prerelease. Test tags (`...-test.<n>`) are never in the catalog.
- **Owner gates.** Each of these needs the owner's explicit yes, given for that action: pushing a release tag, publishing a draft release, merging a promotion pull request, yanking a version, creating an LTS branch, pushing a snapshot tag. An agent or a script never does one of them on its own.
- The release workflow only creates a draft. It cannot publish.

## What the release workflow does

`.github/workflows/release.yml` runs when a tag matching `*--v*` is pushed. It builds one plugin release as a draft. Cost: one Ubuntu job for the build and one short Ubuntu job for the draft per tag ([ci.md](ci.md#release-workflow)). It calls no model and uses no secret except the job's `GITHUB_TOKEN`.

| Stage | Job | Permissions | What it does |
|---|---|---|---|
| Plan | `build` | read | `scripts/release-plan.mjs`: tag syntax, tag version equals `plugin.json` version, a non-empty CHANGELOG section for the version, the asset names, the release notes |
| Guards | `build` | read | Tag commit equals the event commit and the checkout; reachable from `origin/main` or from `origin/lts/*`; no release for this tag exists yet |
| Checks | `build` | read | `claude plugin validate --strict` (the plugin and the catalog); one `build-dist` from the tag commit; `check-packages --commit <sha>`; `check-install-parity --plugin <plugin> --sha <sha>` (throwaway catalog pinned to the tag commit) |
| Assets | `build` | read | Copies only the plugin ZIP and the upload-capable skill ZIPs of that plugin; writes a fresh `SHA256SUMS.txt` for exactly those files; checks it with `sha256sum -c` and against `dist/SHA256SUMS.txt`; uploads the folder as a workflow artifact |
| Draft | `publish` | `contents: write`, `id-token: write`, `attestations: write` | Downloads the artifact; checks it again; attests the files; checks again that no release exists; `gh release create --draft --verify-tag` (plus `--prerelease` for test tags); checks that the draft holds exactly the planned files |

`scripts/release-plan.mjs --tag <tag> [--repo <dir>] [--commit <rev>] [--notes <file>] [--github-output <file>]` exits 0 (planned), 1 (a release check failed: unknown plugin, version differs from `plugin.json`, no CHANGELOG section, unresolvable commit) or 2 (usage error, including a malformed tag). It reads the files at the commit, never the working tree.

**Tag forms.** `<plugin>--v<major>.<minor>.<patch>` for a release, `<plugin>--v<major>.<minor>.<patch>-test.<n>` for a dry run. The version part must equal the plugin's `plugin.json` version, so a test tag is placed on a commit that carries the version it rehearses.

**Assets of one release.** The plugin ZIP (`<plugin>-<version>.zip`), the skill ZIP of every upload-capable skill the plugin ships (`<skill>-v<skill version>-lts.zip`; `casework`, `model-testing`, `author-voice`, `wiki-pages`) and `SHA256SUMS.txt`. `aidd-orchestrator` and the `test-port` skill have no skill ZIP.

**Open point: attestation on a private repository.** The `actions/attest` documentation says that artifact attestations in private or internal repositories need a GitHub Enterprise Cloud plan. This organisation is on the Free plan and the repository is private. The attest step is required, so on this plan it is expected to fail and no draft is created. The first dry run decides. If it fails for this reason, the options are to make the repository public or to change the plan; do not remove the step without recording the decision here. Once an attestation exists, anyone with access can check an asset:

```
gh attestation verify <file> --repo devran-ai/skills
```

**Open point: catalog ref before the tag exists.** The `catalog-entries` rule requires each catalog `ref` to equal `<plugin>--v<version from plugin.json>`, and [CONTRIBUTING.md](../CONTRIBUTING.md) asks for the `ref` change in the version-bump commit. Between that merge and the release, `main` names a tag that does not exist yet. Keep the window short, and let the promotion pull request settle the state (it adds the `sha`). Whether to change that rule is decided with the first promotion.

## 1. Release a plugin version

Needs the owner's yes at steps 6 and 13.

1. Merge the version-bump pull request to `main`. It holds the new `version` in `plugin.json`, `metadata.version` in each changed `SKILL.md`, a `## <version> ...` section with at least one line in the plugin's `CHANGELOG.md`, and the matching `ref` in `.claude-plugin/marketplace.json`.
2. Check that CI on that `main` commit is green.
3. In a clean clone, run `git fetch origin main --tags` and `git switch --detach origin/main`.
4. Print the plan: `node scripts/release-plan.mjs --tag <plugin>--v<version> --commit HEAD`. It must exit 0; read the asset list.
5. Check that the tag and any release for it do not exist: `git ls-remote --tags origin "<plugin>--v<version>"` and `gh release list --repo devran-ai/skills --limit 1000 | grep "<plugin>--v<version>"` print nothing.
6. Ask the owner for the yes to push the tag. State the plugin, version and commit sha.
7. Create the tag on that commit: `git tag -a <plugin>--v<version> -m "<plugin> <version>" "$(git rev-parse HEAD)"`.
8. Push only that tag: `git push origin refs/tags/<plugin>--v<version>`.
9. Watch the run: `gh run list --workflow release.yml --limit 3`, then `gh run watch <run-id>`.
10. Open the draft release. Check the title, the notes (they must equal the CHANGELOG section), the asset list and `SHA256SUMS.txt`.
11. Download the assets into a new empty folder. Run `shasum -a 256 -c SHA256SUMS.txt` (macOS) or `sha256sum -c SHA256SUMS.txt` (Linux).
12. For each asset run `gh attestation verify <file> --repo devran-ai/skills`. Every one must print a successful verification.
13. Ask the owner for the yes to publish. Publish with `gh release edit <tag> --draft=false --latest=false --repo devran-ai/skills` (the repository has one release per plugin, so no release is "latest").
14. Continue with procedure 3 (promotion). The version is not offered to users until that pull request is merged.

**If the run fails.** Nothing is published. Read the failing step; the plan step names the reason for a tag or changelog problem. A draft that was created but is incomplete is deleted by the owner: `gh release delete <tag> --repo devran-ai/skills` (without `--cleanup-tag`). A tag that never produced a published release may be deleted by the owner (`git push origin :refs/tags/<tag>` and `git tag -d <tag>`) and created again on the fixed commit, after the fix went through a pull request. A version that was published is never reused.

## 2. Dry run with a test tag

Rehearses procedure 1 without a real release. The workflow file is taken from the tagged commit, so `release.yml` must already be on `main` and the test tag must sit on a commit of `main`.

1. Pick a plugin. Read its version in `plugins/<plugin>/.claude-plugin/plugin.json`.
2. Run `node scripts/release-plan.mjs --tag <plugin>--v<version>-test.1 --commit origin/main`. It must exit 0.
3. Ask the owner for the yes to push the test tag.
4. Run `git tag -a <plugin>--v<version>-test.1 -m "dry run" "$(git rev-parse origin/main)"` and `git push origin refs/tags/<plugin>--v<version>-test.1`.
5. Watch the run as in procedure 1, step 9.
6. Check the result. A complete dry run leaves one draft, marked prerelease, titled `<plugin> <version> (test 1)`, whose notes start with "Test release, do not publish", holding the plugin ZIP, the skill ZIPs and `SHA256SUMS.txt`, and one attestation per asset (verify as in procedure 1, step 12).
7. Record the outcome (including whether the attest step worked on this plan) in [ci.md](ci.md#release-workflow).
8. Clean up, by the owner: `gh release delete <plugin>--v<version>-test.1 --repo devran-ai/skills --yes`, then `git push origin :refs/tags/<plugin>--v<version>-test.1`, then `git tag -d <plugin>--v<version>-test.1`. The draft is deleted first, so the tag never sits under a published release. A test release is never published.
9. Optional, to prove the stops: push a second test tag whose number is new but whose version differs from `plugin.json`; the `plan` step must fail. Push a tag on a commit that is not on `main`; the guard must fail. Delete these tags the same way.

## 3. Promotion pull request

Makes a published release installable. Needs the owner's yes at step 12. Always a pull request, never a push to `main`.

1. Check that the release is published and not a prerelease: `gh release view <tag> --repo devran-ai/skills --json isDraft,isPrerelease,assets`. `isDraft` and `isPrerelease` must be `false`.
2. Download the assets into a new empty folder and verify `SHA256SUMS.txt` and each attestation as in procedure 1, steps 11 and 12.
3. Read the commit the tag points to: `git rev-list -n 1 <tag>`. It must equal the `sha` in the build run's summary.
4. Create a branch `chore/promote-<plugin>-<version>` from `main`.
5. In `.claude-plugin/marketplace.json` set, for the plugin's entry, `source.ref` to the tag and add `source.sha` with the 40-character commit. Do not add a `version` field.
6. In `release/catalog.json` (created by the first promotion pull request) set the plugin's component entry as described below: version, tag, sha, every asset with its URL and its sha256 from `SHA256SUMS.txt`, and the LTS dates.
7. Run `claude plugin validate . --strict`. It must pass.
8. Run `node scripts/build-dist.mjs --commit <sha> --out <new empty folder>` and `node scripts/check-packages.mjs --dist <that folder> --commit <sha>`. Both must pass.
9. Optional, only when the Node version equals the workflow's `NODE_VERSION`: compare the rebuilt ZIPs with the release assets (`cmp`). Equal bytes prove the release is reproducible; different bytes with a different Node build prove nothing.
10. Install from GitHub into an empty config dir: `export CLAUDE_CONFIG_DIR=<new empty folder>`, `claude plugin marketplace add devran-ai/skills#chore/promote-<plugin>-<version>`, `claude plugin install <plugin>@devran`. This needs the git credentials described in [installation.md](installation.md).
11. Compare the installed copy with the plugin ZIP: unzip the ZIP, then `node scripts/manifest.mjs --compare <config>/plugins/cache/devran/<plugin>/<version> <unzipped>/<plugin> --exclude .in_use`. It must exit 0. In `<config>/plugins/installed_plugins.json` the `gitCommitSha` of the plugin must equal the sha. These steps use documented commands but have not been run against this repository yet; the first promotion records the result here and corrects anything that differs.
12. Open the pull request. The body lists the plugin, version, tag, sha and the results of steps 7 to 11. Ask the owner for the yes to merge.
13. The owner merges. Do not merge your own pull request.
14. Delete the branch after the merge.

### `release/catalog.json`

The record of what is promoted: one entry per plugin, read by people and scripts, never installed from. The marketplace catalog `.claude-plugin/marketplace.json` stays the file Claude Code reads. Format (schema 1):

```json
{
  "schema": 1,
  "components": {
    "<plugin>": {
      "version": "<x.y.z>",
      "tag": "<plugin>--v<x.y.z>",
      "sha": "<40 hex>",
      "lts": { "start": "<yyyy-mm-dd>", "end": "<yyyy-mm-dd>" },
      "assets": [
        {
          "name": "<plugin>-<x.y.z>.zip",
          "url": "https://github.com/devran-ai/skills/releases/download/<plugin>--v<x.y.z>/<plugin>-<x.y.z>.zip",
          "sha256": "<64 hex>"
        }
      ],
      "yanked": [
        { "version": "<x.y.z>", "date": "<yyyy-mm-dd>", "reason": "<one line>", "replacement": "<x.y.z>" }
      ]
    }
  }
}
```

- `components` has one key per plugin folder. `assets` holds the plugin ZIP and each skill ZIP of that release, and no other file.
- `lts.start` is the start date of the release line in the README table; `lts.end` is 12 months later.
- `yanked` is optional; it is the audit trail written by procedure 4 and never lists the current version.
- `sha` equals `source.sha` in `marketplace.json`; each `sha256` equals the line in the release's `SHA256SUMS.txt`.
- An entry is written only for a published release that is not a prerelease. Nothing in the file points to a draft, a missing asset or a test tag.

## 4. Yank a version

For a published version that must not be installed any more: a security problem, data loss, a broken install or wrong content. Needs the owner's yes at steps 1 and 7. The tag, the release and its assets stay exactly as they are.

1. Ask the owner for the decision to yank, with the version and the reason in one line.
2. Create a branch `fix/yank-<plugin>-<version>` from `main`.
3. In `.claude-plugin/marketplace.json` set the plugin's `source.ref` and `source.sha` back to the last good version. Find it in `release/catalog.json` or in the release list.
4. In `release/catalog.json` set the component entry back to the last good version and append the yanked version to `yanked` with the date, the reason and the replacement (the fix version, once it exists).
5. Run `claude plugin validate . --strict` and the checks of procedure 3, steps 7 and 8, for that plugin.
6. Open the pull request.
7. Ask the owner for the yes to merge, then the owner merges. Until then the yanked version stays in the catalog.
8. Mark the release notes: `gh release edit <tag> --repo devran-ai/skills --notes-file <file>` with a first line `YANKED <yyyy-mm-dd>: <reason>. Use <version> instead.` followed by the original notes. Edit the notes only; never delete or replace an asset, and never touch the tag.
9. If it is a security problem, open a private security advisory on the repository ([SECURITY.md](../SECURITY.md)). Publish the advisory after the fix release is out.
10. Fix the cause on `main` through a pull request. The fix gets a new version, never the yanked one. Release it with procedure 1 and promote it with procedure 3; its CHANGELOG section names the yanked version.
11. After the fix is promoted, set `replacement` of the `yanked` record to the new version.

If the yanked version is the first release of a plugin, there is nothing to roll back to. The `catalog-entries` rule needs one entry per plugin folder, so the owner decides how that state is shown before step 3.

## 5. LTS backport

A fix for an older release line while `main` has moved on. The window is 12 months from the line's start date ([README](../README.md#versioning-and-long-term-support)); after it no backport is made. This procedure has not been exercised yet; the first backport verifies it and corrects this text.

1. Check that the line is inside its window: `lts.end` in `release/catalog.json`, or the start date in the README table.
2. Fix the problem on `main` first, through a pull request, unless it does not exist there.
3. Ask the owner for the yes to create the branch `lts/<plugin>-<line>`, for example `lts/casework-4.1` (skill line 4.1.x) or `lts/test-port-1.0` (plugin line 1.0.x). The branch is created from the tag of the newest release of that line and is protected like `main`.
4. If that tag is older than `.github/workflows/release.yml`, bring `.github/`, `scripts/` and `tests/scripts/` from `main` into the branch in a first pull request that changes nothing under `plugins/`.
5. Create a branch from `lts/<plugin>-<line>` and apply the fix with `git cherry-pick -x <main commit>` (or write it by hand when it does not apply).
6. Raise the patch version of the plugin (and of the skill, where it has its own) so that it stays inside the line. Check that the version is not already a tag: `git ls-remote --tags origin "<plugin>--v<version>"` prints nothing.
7. Add the CHANGELOG section and set the `ref` in `.claude-plugin/marketplace.json` of the branch.
8. Open the pull request against `lts/<plugin>-<line>`. CI runs on every pull request. Ask the owner for the yes to merge.
9. Release the new version from the branch with procedure 1 (the workflow accepts a tag whose commit is reachable from an `origin/lts/*` branch).
10. Promote it with procedure 3, with the pull request targeting the LTS branch. Users on the line pin the marketplace with `devran-ai/skills#lts/<plugin>-<line>` (documented by Claude Code as `#<ref>`; not verified for this repository). `main`'s catalog changes only when the backport is the newest version.
11. When the window ends, leave the branch in place, protected, and make no further releases from it.

## 6. Company snapshot tag

A frozen, reviewed state of the whole marketplace for a company that does not follow `main`. Needs the owner's yes at steps 3 and 5.

1. Check that `main` is in a promoted state: every entry in `.claude-plugin/marketplace.json` has `ref` and `sha`, and `release/catalog.json` agrees. Check that CI on that commit is green.
2. Name the tag `snapshot-<yyyy>-<mm>-<dd>`. The name must not contain `--v`, which would start the release workflow.
3. Ask the owner for the yes to create the snapshot, with the date and the commit.
4. Run `git tag -a snapshot-<yyyy>-<mm>-<dd> -m "company snapshot" <sha>`.
5. Run `git push origin refs/tags/snapshot-<yyyy>-<mm>-<dd>`, after the owner's yes.
6. Send the company the add command: `claude plugin marketplace add devran-ai/skills#snapshot-<yyyy>-<mm>-<dd>`. The catalog at that tag pins every plugin to a tag and a commit, so the company gets exactly the promoted releases.
7. Tell the company to leave auto-update off for the marketplace. Claude Code leaves it off by default and a user turns it on under Marketplaces in `/plugin`; an administrator can set `autoUpdate` in managed settings. To move to a newer snapshot the company removes the marketplace and adds the new snapshot.
8. A snapshot tag is never moved or deleted. Claude Code does not allow two marketplaces with the same name, so a company holds one snapshot of `devran` at a time. A later snapshot has a new date.
