// Release planning for a plugin tag (Node stdlib only): tag syntax, version check, asset names, release notes.
import { run, git, parseFrontmatter, pluginZipName, skillZipName, UPLOAD_CAPABLE_SKILLS, UsageError } from './common.mjs';
import { installZipName } from './installers.mjs';

export const CHECKSUMS_FILE = 'SHA256SUMS.txt';

// <plugin>--v<major>.<minor>.<patch> or <plugin>--v<major>.<minor>.<patch>-test.<n> (dry-run tags).
// Plugin names are lower-case letters, digits and single hyphens; leading zeros in numbers are refused.
const TAG_RE = /^([a-z0-9]+(?:-[a-z0-9]+)*)--v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))(?:-test\.((?:0|[1-9]\d*)))?$/;

/** A malformed tag or argument is a usage error (exit 2). */
export function parseTag(tag) {
  const m = TAG_RE.exec(String(tag ?? ''));
  if (!m) {
    throw new UsageError(`tag "${tag}" does not match <plugin>--v<major>.<minor>.<patch> or <plugin>--v<major>.<minor>.<patch>-test.<n>`);
  }
  return { plugin: m[1], version: m[2], isTest: m[3] !== undefined, testNumber: m[3] === undefined ? null : Number(m[3]) };
}

/** A failed release check (exit 1): the tag is well formed but does not describe a releasable state. */
export class ReleaseCheckError extends Error {}

/**
 * Body of the CHANGELOG section for a version: the lines after the "## <version> ..." heading up to the next
 * "## " heading, trimmed. The heading must start with the exact version followed by a space, "(" or the end of
 * the line, so "1.0.1" never matches "1.0.10". Returns null when the section is missing or has no body.
 */
export function extractChangelogSection(text, version) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const heading = new RegExp(`^##[ \\t]+${escaped}(?:[ \\t(]|$)`);
  const start = lines.findIndex((l) => heading.test(l));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##[ \t]/.test(lines[i])) { end = i; break; }
  }
  const body = lines.slice(start + 1, end).join('\n').trim();
  return body === '' ? null : body;
}

function showFile(repo, sha, path) {
  const r = run('git', ['-C', repo, 'show', `${sha}:${path}`]);
  return r.status === 0 ? r.stdout : null;
}

/**
 * Plans the release of one plugin tag from the files at a commit. Never reads the working tree.
 * Throws UsageError for a malformed tag, ReleaseCheckError for everything the repository state can fail.
 */
export function planRelease({ repo, tag, commit }) {
  const t = parseTag(tag);
  const rev = commit ?? `refs/tags/${tag}`;
  const resolved = run('git', ['-C', repo, '-c', 'core.autocrlf=false', 'rev-parse', '--verify', `${rev}^{commit}`]);
  if (resolved.status !== 0) throw new ReleaseCheckError(`cannot resolve ${rev} to a commit in ${repo}`);
  const sha = resolved.stdout.trim();

  const manifestPath = `plugins/${t.plugin}/.claude-plugin/plugin.json`;
  const manifestText = showFile(repo, sha, manifestPath);
  if (manifestText === null) throw new ReleaseCheckError(`unknown plugin "${t.plugin}": ${manifestPath} does not exist at ${sha}`);
  let manifest;
  try { manifest = JSON.parse(manifestText); } catch (e) { throw new ReleaseCheckError(`${manifestPath} is not valid JSON: ${e.message}`); }
  if (manifest.name !== t.plugin) throw new ReleaseCheckError(`${manifestPath}: name "${manifest.name}" differs from the tag's plugin "${t.plugin}"`);
  if (manifest.version !== t.version) {
    throw new ReleaseCheckError(`tag version ${t.version} differs from plugin.json version ${manifest.version} at ${sha}`);
  }

  const changelog = showFile(repo, sha, `plugins/${t.plugin}/CHANGELOG.md`);
  if (changelog === null) throw new ReleaseCheckError(`plugins/${t.plugin}/CHANGELOG.md does not exist at ${sha}`);
  const section = extractChangelogSection(changelog, t.version);
  if (section === null) throw new ReleaseCheckError(`plugins/${t.plugin}/CHANGELOG.md has no non-empty section for version ${t.version}`);

  // Skill ZIPs: upload-capable skills this plugin ships, named exactly as build-dist names them.
  const listing = git(repo, ['ls-tree', '-d', '--name-only', sha, `plugins/${t.plugin}/skills/`]).stdout;
  const shipped = listing.split('\n').filter(Boolean).map((p) => p.split('/').pop());
  const skillZips = [];
  for (const skill of UPLOAD_CAPABLE_SKILLS) {
    if (!shipped.includes(skill)) continue;
    const skillMd = showFile(repo, sha, `plugins/${t.plugin}/skills/${skill}/SKILL.md`);
    const version = skillMd === null ? null : parseFrontmatter(skillMd).version;
    if (!version) throw new ReleaseCheckError(`plugins/${t.plugin}/skills/${skill}/SKILL.md has no metadata.version at ${sha}`);
    skillZips.push(skillZipName({ skill, version }));
  }
  // The install package of the plugin (scripts/build-installers.mjs) is an asset when the commit has installers/.
  // A commit without it (an LTS branch cut before installers/ existed) releases without an install ZIP.
  const installPackage = git(repo, ['ls-tree', '--name-only', sha, 'installers']).stdout.trim() === 'installers';
  const zips = [pluginZipName({ name: t.plugin, version: t.version }), ...skillZips, ...(installPackage ? [installZipName(t.plugin)] : [])];

  const notes = t.isTest
    ? `**Test release, do not publish.** Built from the test tag \`${tag}\` to prove the release workflow. It is a draft and a prerelease and must never be referenced by the catalog. The owner deletes the draft and the unpublished test tag after the dry run.\n\n${section}\n`
    : `${section}\n`;

  return {
    tag, plugin: t.plugin, version: t.version, is_test: t.isTest, sha,
    title: t.isTest ? `${t.plugin} ${t.version} (test ${t.testNumber})` : `${t.plugin} ${t.version}`,
    assets: zips, install_package: installPackage, checksums_file: CHECKSUMS_FILE, notes,
  };
}
