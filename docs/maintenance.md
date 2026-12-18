# Maintenance

How releases are made, promoted, withdrawn and backported. Each procedure is a checklist: one action per step. The build and checks are in [packaging.md](packaging.md), the CI jobs in [ci.md](ci.md).

## Rules that never bend

- A tag under a published release is never moved or deleted, and a published release is never deleted. A fix always gets a new version. Only a tag that never produced a published release (a failed run, a test tag) may be deleted, by the owner.
- Published assets are never replaced. The assets of a release are its ZIPs and `SHA256SUMS.txt`; ZIPs are never committed to the repository.
- The catalog never references a draft release, a missing asset or a prerelease. Test tags (`...-test.<n>`) are never in the catalog.
- **Owner gates.** Each of these needs the owner's explicit yes, given for that action: pushing a release tag, publishing a draft release, merging a promotion pull request, yanking a version, creating an LTS branch, pushing a snapshot tag, deleting a draft or an unpublished tag, re-running a release. An agent or a script never does one of them on its own.
- The release workflow only creates a draft. It cannot publish.
- A draft is never published without an attestation (see the attestation rule below).

## What the release workflow does

`.github/workflows/release.yml` runs when a tag matching `*--v*` is pushed. It builds one plugin release as a draft. Cost: one Ubuntu job for the build and one short Ubuntu job for the draft per tag ([ci.md](ci.md#release-workflow)). It calls no model and uses no secret except the job's `GITHUB_TOKEN`.

| Stage | Job | Permissions | What it does |
|---|---|---|---|
| Plan | `build` | read | `scripts/release-plan.mjs`: tag syntax, tag version equals `plugin.json` version, a non-empty CHANGELOG section for the version, the asset names, the release notes |
| Guards | `build` | read | Tag commit equals the event commit and the checkout; reachable from `origin/main` or from `origin/lts/*` (an accident guard, see below); no release for this tag exists yet |
| Checks | `build` | read | `claude plugin validate --strict` (the plugin and the catalog); one `build-dist` and one `build-installers --dist dist` from the tag commit; `check-packages --commit <sha> --installers dist-install`; `check-install-parity --plugin <plugin> --sha <sha>` (throwaway catalog pinned to the tag commit) |
| Assets | `build` | read | Copies only the plugin ZIP, the upload-capable skill ZIPs and the install package (`<plugin>-install.zip`) of that plugin; writes a fresh `SHA256SUMS.txt` for exactly those files; checks it with `sha256sum -c` and against `dist/SHA256SUMS.txt` and `dist-install/SHA256SUMS.txt`; uploads the folder as a workflow artifact |
| Draft | `publish` | `contents: write`, `id-token: write`, `attestations: write` | Downloads the artifact; checks it again; when the repository is public, attests the files (one attestation covering all assets), otherwise prepends the not-attested warning to the notes, adds "(not attested)" to the title and marks the draft as a prerelease; checks again that no release exists and that the remote tag still points to the build commit; `gh release create --draft --verify-tag` (plus `--prerelease` for test tags); checks that the draft holds exactly the planned files (read with `gh release view <tag>`, which finds a draft that the REST release list can leave out; retried for up to about 30 s) |

`scripts/release-plan.mjs --tag <tag> [--repo <dir>] [--commit <rev>] [--notes <file>] [--github-output <file>]` exits 0 (planned), 1 (a release check failed: unknown plugin, version differs from `plugin.json`, no CHANGELOG section, unresolvable commit) or 2 (usage error, including a malformed tag). It reads the files at the commit, never the working tree.

**Tag forms.** `<plugin>--v<major>.<minor>.<patch>` for a release, `<plugin>--v<major>.<minor>.<patch>-test.<n>` for a dry run. The version part must equal the plugin's `plugin.json` version, so a test tag is placed on a commit that carries the version it rehearses.

**Assets of one release.** The plugin ZIP (`<plugin>-<version>.zip`), the skill ZIP of every upload-capable skill the plugin ships (`<skill>-v<skill version>-lts.zip`; `casework`, `model-testing`, `author-voice`, `wiki-pages`), the install package of the plugin (`<plugin>-install.zip`: the plugin ZIP, installers for Mac and Windows, README and guides; [installation.md](installation.md#installer-packages); only when the tag commit has `installers/`, see the LTS backport rule below) and `SHA256SUMS.txt`. `aidd-orchestrator` and the `test-port` skill have no skill ZIP. The combined `devran-install.zip` is not a release asset (a release is one plugin); build it locally with `node scripts/build-installers.mjs --out dist-install`.

**Attestation: only while the repository is public (owner decision).** The `actions/attest` documentation says that artifact attestations in private or internal repositories need a GitHub Enterprise Cloud plan; this organisation is on the Free plan and the repository is private. So the `publish` job reads the repository visibility from the API at run time (not from the event payload: a re-run reuses the original event, which would still say "private").

- Public: the assets are attested (one attestation covering all assets) and the step is required; a failure stops the release. The job summary lists the `gh attestation verify <file> --repo devran-ai/skills` commands.
- Not public: no attestation is made. The first lines of the draft's release notes say "Not attested: built while the repository was private. Do not publish this draft; rebuild it after the repository is public", and the job summary says the attestation was skipped and why.
- **Rule: a draft is never published without an attestation.** A draft with the not-attested warning is never published; see procedure 7 to rebuild it. Until the repository is public, a draft is useful only to check the build.

Once an attestation exists, anyone with access can check an asset:

```
gh attestation verify <file> --repo devran-ai/skills
```

**The ancestor guard is an accident guard.** It stops a tag on a stray commit. It is not access control: the workflow file is read from the tagged commit, so anyone who can push a tag, or an `lts/*` branch, can change what runs. Who may create `*--v*` tags and `lts/**` branches (tag and branch rulesets) is an owner decision for T-11; "protected like `main`" is not verified, because the repository is private on the Free plan.

**Catalog `ref` rule.** The `catalog-entries` rule requires each catalog `ref` to be `<plugin>--v<x.y.z>` (never a test tag) with a version equal to or lower than the `plugin.json` version. So a version-bump pull request leaves the `ref` at the old, published tag, and only the promotion pull request moves it to the new tag (and adds the `sha`) after the owner published the release. The `sha` must be the commit the tag points to: the client installs the `sha` even when the tag points elsewhere, so `catalog-entries` fails on a mismatch. A yank moves it back to an older tag and passes CI.

**One-time exception.** Today `main`'s catalog already names the first-release tags (for example `casework--v1.0.8`). Once such a tag is pushed it resolves before any promotion pull request, without a `sha`. The catalog is not advertised until T-12 and T-15, so this window has no users. The same exception returns for the first release of every new plugin: `catalog-entries` needs one entry per plugin folder, so a new plugin's entry names its first tag before that tag is published. The owner decides when the catalog, or a new plugin in it, is advertised. Every later version of a plugin follows the rule above.

## 1. Release a plugin version

Needs the owner's yes at steps 6 and 13.

1. Merge the version-bump pull request to `main`. It holds the new `version` in `plugin.json`, `metadata.version` in each changed `SKILL.md`, a `## <version> ...` section with at least one line in the plugin's `CHANGELOG.md`, and no change to the `ref` in `.claude-plugin/marketplace.json`: the catalog keeps naming the last promoted version.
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
12. Read the first line of the draft's notes. If it says "Not attested", stop: do not publish this draft; use procedure 7 after the repository is public. Otherwise run `gh attestation verify <file> --repo devran-ai/skills` for each asset; the release has one attestation that covers all assets, and the command must pass for every file.
13. Ask the owner for the yes to publish (only for an attested draft). Publish with `gh release edit <tag> --draft=false --latest=false --repo devran-ai/skills` (the repository has one release per plugin, so no release is "latest").
14. Continue with procedure 3 (promotion). Except for the first-release exception above, users keep getting the previously promoted version until the promotion pull request is merged, because the catalog `ref` still names the old tag.

**If the run fails.** Nothing is published. Read the failing step; the plan step names the reason for a tag or changelog problem. A draft that was created but is incomplete is deleted by the owner: `gh release delete <tag> --repo devran-ai/skills` (without `--cleanup-tag`). A tag that never produced a published release may be deleted by the owner (`git push origin :refs/tags/<tag>` and `git tag -d <tag>`) and created again on the fixed commit, after the fix went through a pull request. A version that was published is never reused.

## 2. Dry run with a test tag

Rehearses procedure 1 without a real release. The workflow file is taken from the tagged commit, so `release.yml` must already be on `main` and the test tag must sit on a commit of `main`.

1. Pick a plugin. Read its version in `plugins/<plugin>/.claude-plugin/plugin.json`.
2. Run `node scripts/release-plan.mjs --tag <plugin>--v<version>-test.1 --commit origin/main`. It must exit 0.
3. Ask the owner for the yes to push the test tag.
4. Run `git tag -a <plugin>--v<version>-test.1 -m "dry run" "$(git rev-parse origin/main)"` and `git push origin refs/tags/<plugin>--v<version>-test.1`.
5. Watch the run as in procedure 1, step 9.
6. Check the result. A complete dry run leaves one draft, marked prerelease, titled `<plugin> <version> (test 1)`, whose notes start with "Test release, do not publish", holding the plugin ZIP, the skill ZIPs, the install ZIP and `SHA256SUMS.txt`, and, when the repository is public, an attestation that covers all of them (verify as in procedure 1, step 12). While the repository is private the draft carries the not-attested warning and "(not attested)" in its title instead; that is the expected result.
7. Record the outcome (the repository visibility at the time, and whether the attestation step ran) in [ci.md](ci.md#release-workflow).
8. Clean up, by the owner: `gh release delete <plugin>--v<version>-test.1 --repo devran-ai/skills --yes`, then `git push origin :refs/tags/<plugin>--v<version>-test.1`, then `git tag -d <plugin>--v<version>-test.1`. The draft is deleted first, so the tag never sits under a published release. A test release is never published.
9. Optional, to prove the stops: push a second test tag whose number is new but whose version differs from `plugin.json`; the `plan` step must fail. Push a tag on a commit that is not on `main`; the guard must fail. Delete these tags the same way.

## 3. Promotion pull request

Makes a published release installable. Needs the owner's yes at step 12. Always a pull request, never a push to `main`.

1. Check that the release is published and not a prerelease: `gh release view <tag> --repo devran-ai/skills --json isDraft,isPrerelease,assets`. `isDraft` and `isPrerelease` must be `false`.
2. Download the assets into a new empty folder and verify `SHA256SUMS.txt` and each attestation as in procedure 1, steps 11 and 12. A release published without an attestation is not promoted.
3. Read the commit the tag points to: `git rev-list -n 1 <tag>`. It must equal the `sha` in the build run's summary.
4. Create a branch `chore/promote-<plugin>-<version>` from `main`.
5. In `.claude-plugin/marketplace.json` set, for the plugin's entry, `source.ref` to the tag and add `source.sha` with the 40-character commit. Do not add a `version` field.
6. In `release/catalog.json` (created by the first promotion pull request) set the plugin's component entry as described below: version, tag, sha, every asset with its URL and its sha256 from `SHA256SUMS.txt`, and the LTS dates.
7. Run `claude plugin validate . --strict`. It must pass.
8. Run `node scripts/build-dist.mjs --commit <sha> --out <new empty folder>` and `node scripts/check-packages.mjs --dist <that folder> --commit <sha>`. Both must pass.
9. Optional, only when the Node version equals the workflow's `NODE_VERSION`: compare the rebuilt ZIPs with the release assets (`cmp`). Equal bytes prove the release is reproducible; different bytes with a different Node build prove nothing.
10. Install from GitHub into an empty config dir: `export CLAUDE_CONFIG_DIR=<new empty folder>`, `claude plugin marketplace add devran-ai/skills#chore/promote-<plugin>-<version>`, `claude plugin install <plugin>@devran`. This needs the git credentials described in [installation.md](installation.md).
11. Compare the installed copy with the plugin ZIP: unzip the ZIP, then `node scripts/manifest.mjs --compare <config>/plugins/cache/devran/<plugin>/<version> <unzipped>/<plugin> --exclude .in_use`. It must exit 0. In `<config>/plugins/installed_plugins.json` the `gitCommitSha` of the plugin must equal the sha. The same install and compare ran for all six plugins from the GitHub marketplace on 2026-11-21 ([compatibility.md](compatibility.md#install-from-the-github-marketplace)); the promotion itself has not run yet, and the first one records its result here.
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

- `components` has one key per plugin folder. `assets` holds the plugin ZIP, each skill ZIP and the install ZIP of that release, and no other file.
- `lts.start` is the start date of the release line in the README table; `lts.end` is 12 months later.
- `yanked` is optional; it is the audit trail written by procedure 4 and never lists the current version.
- `sha` equals `source.sha` in `marketplace.json`; each `sha256` equals the line in the release's `SHA256SUMS.txt`.
- An entry is written only for a published release that is not a prerelease. Nothing in the file points to a draft, a missing asset or a test tag.

## 4. Yank a version

For a published version that must not be installed any more: a security problem, data loss, a broken install or wrong content. Needs the owner's yes at steps 1 and 7. The tag, the release and its assets stay exactly as they are.

1. Ask the owner for the decision to yank, with the version and the reason in one line.
2. Create a branch `fix/yank-<plugin>-<version>` from `main`.
3. In `.claude-plugin/marketplace.json` set the plugin's `source.ref` and `source.sha` back to the last good version. Find it in `release/catalog.json` or in the release list. An older `ref` than `plugin.json` passes the `catalog-entries` rule.
4. In `release/catalog.json` set the component entry back to the last good version and append the yanked version to `yanked` with the date, the reason and the replacement (the fix version, once it exists).
5. Run `claude plugin validate . --strict` and `node scripts/check-packages.mjs --dist <dist built from the new main commit> --commit HEAD`; both pass with the older `ref`.
6. Open the pull request.
7. Ask the owner for the yes to merge, then the owner merges. Until then the yanked version stays in the catalog.
8. Mark the release notes: `gh release edit <tag> --repo devran-ai/skills --notes-file <file>` with a first line `YANKED <yyyy-mm-dd>: <reason>. Use <version> instead.` followed by the original notes. Edit the notes only; never delete or replace an asset, and never touch the tag.
9. If it is a security problem, open a private security advisory on the repository ([SECURITY.md](../SECURITY.md)). Publish the advisory after the fix release is out.
10. Fix the cause on `main` through a pull request. The fix gets a new version, never the yanked one. Release it with procedure 1 and promote it with procedure 3; its CHANGELOG section names the yanked version.
11. After the fix is promoted, set `replacement` of the `yanked` record to the new version.

If the yanked version is the first release of a plugin, there is nothing to roll back to. The `catalog-entries` rule needs one entry per plugin folder, so the owner decides how that state is shown before step 3.

## 5. LTS backport

A fix for an older release line while `main` has moved on. The window is 12 months from the line's start date ([README](../README.md#versioning-and-long-term-support)); after it no backport is made. This procedure has not been exercised yet; the first backport verifies it and corrects this text.

**Install packages on a backport branch.** The release workflow builds `<plugin>-install.zip` only when the tag commit has `installers/` (the plan's `install_package` output, `scripts/release-plan.mjs`). A branch cut before `installers/` existed releases without an install ZIP and without the installer checks; that is not an error. To give a backport the install package, cherry-pick `installers/` (and the `.gitattributes`, `check-checkout.sh` and workflow changes that go with it) onto the branch first.

1. Check that the line is inside its window: `lts.end` in `release/catalog.json`, or the start date in the README table.
2. Fix the problem on `main` first, through a pull request, unless it does not exist there.
3. Ask the owner for the yes to create the branch `lts/<plugin>-<line>`, for example `lts/casework-4.1` (skill line 4.1.x) or `lts/test-port-1.0` (plugin line 1.0.x). The branch is created from the tag of the newest release of that line. Branch protection for `lts/**` is an owner decision (T-11) and is not verified yet.
4. If that tag is older than `.github/workflows/release.yml`, bring `.github/`, `scripts/` and `tests/scripts/` from `main` into the branch in a first pull request that changes nothing under `plugins/`.
5. Create a branch from `lts/<plugin>-<line>` and apply the fix with `git cherry-pick -x <main commit>` (or write it by hand when it does not apply).
6. Raise the patch version of the plugin (and of the skill, where it has its own) so that it stays inside the line. Check that the version is not already a tag: `git ls-remote --tags origin "<plugin>--v<version>"` prints nothing.
7. Add the CHANGELOG section. Leave the `ref` in `.claude-plugin/marketplace.json` alone; the promotion pull request moves it. The backport may be lower than `plugin.json` on `main`: the catalog rule only requires the `ref` not to exceed the `plugin.json` version of the same branch.
8. Open the pull request against `lts/<plugin>-<line>`. CI runs on every pull request. Ask the owner for the yes to merge.
9. Release the new version from the branch with procedure 1 (the workflow accepts a tag whose commit is reachable from an `origin/lts/*` branch).
10. Promote it with procedure 3, with the pull request targeting the LTS branch. Users on the line pin the marketplace with `devran-ai/skills#lts/<plugin>-<line>` (documented by Claude Code as `#<ref>`; not verified for this repository). `main`'s catalog changes only when the backport is the newest version (a `ref` on `main` never exceeds `main`'s `plugin.json`, so a lower backport version is accepted there too).
11. When the window ends, leave the branch in place and make no further releases from it.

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

## 7. Rebuild a not-attested draft after the repository is public

For a draft built while the repository was private (its notes start with "Not attested"). Every step is owner-gated: the owner does it or gives the explicit yes first. The tag has never been under a published release, so it may be deleted.

1. Check that the repository is public.
2. The owner deletes the unpublished, unattested draft: `gh release delete <tag> --repo devran-ai/skills --yes` (without `--cleanup-tag`). Check that `gh release list --repo devran-ai/skills --limit 1000` no longer shows the tag.
3. The owner re-runs the release workflow for the same tag: on GitHub, Actions, the run for that tag, "Re-run all jobs". The re-run builds the same tag commit with the workflow file of that commit, and reads the visibility again, so it attests.
4. Re-runs are only possible for a limited time (GitHub's documentation gives 30 days after the first run). If "Re-run all jobs" is not offered, the owner deletes the unpublished tag (`git push origin :refs/tags/<tag>` and `git tag -d <tag>`) and pushes it again at the same commit (`git push origin refs/tags/<tag>` after `git tag -a <tag> -m "<plugin> <version>" <sha>`); the sha must equal the one in the first run's summary. Do this only when no release for the tag was ever published.
5. Watch the run as in procedure 1, step 9. The new draft must not start with the "Not attested" warning.
6. Continue with procedure 1 from step 10 (check, verify the attestations, publish with the owner's yes).

Cost: each rebuild is one more `build` and `publish` run (two Ubuntu jobs, [ci.md](ci.md#release-workflow)).


## 8. Freshness check before a skill release

Skills that name versions, paths or "latest" values go stale with the vendor's releases. Before tagging such a skill, run:

```bash
node scripts/check-skill-freshness.mjs --dir plugins/<plugin>/skills/<skill> --max-age-days 90 --links
```

It lists every fact whose verification date (a date after "read", "checked", "observed", "verified", "snapshot" or "results") is older than the limit, and every link that fails. Links into this repository fail while it is private; ignore those. For each stale fact, check it against the source the line names and update the date, or mark it `not re-checked`. Re-check, never just bump the date.

**casework, a new Pega release line.** When the plugin's guides gain a folder (for example `27-1`) or a user reports a new Infinity version: add its row to `references/versions.md` with the source and the date read, add its observed Studio paths to a `references/studio-navigation-<line>.md` (copy the structure of `studio-navigation-26.md`), and point SKILL.md's routing row at it. Paths go in only after they were seen on screen on that version. A "Skill correction" line from a user's result is the usual trigger.
