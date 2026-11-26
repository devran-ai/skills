import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { commitAll, git, UsageError } from '../../scripts/lib/common.mjs';
import { ReleaseCheckError, extractChangelogSection, parseTag, planRelease } from '../../scripts/lib/release.mjs';
import { cleanup, makeTree, put, tempDir } from './fixtures.mjs';

const SCRIPT = fileURLToPath(new URL('../../scripts/release-plan.mjs', import.meta.url));
const cli = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60_000 });

const CHANGELOG = (version, extra = '') => `# Changelog\n\n## ${version} LTS - 2026-01-02\n\n- Fixed a thing.\n- Added another.\n\n## 0.0.1 LTS (2025-12-31)\n\n- Old entry.\n${extra}`;

/** A git repo holding the makeTree plugins with CHANGELOG files; returns { repo, sha }. */
function makeRepo(mutate = () => {}) {
  const repo = tempDir('devran-release-');
  makeTree(repo);
  put(repo, 'plugins/alpha-companion/CHANGELOG.md', CHANGELOG('1.2.3'));
  put(repo, 'plugins/beta-content/CHANGELOG.md', CHANGELOG('0.1.0'));
  put(repo, 'plugins/aidd-orchestrator/CHANGELOG.md', CHANGELOG('1.0.0'));
  put(repo, 'installers/install.sh', '#!/bin/bash\n'); // a commit with installers/ has install packages
  mutate(repo);
  git(repo, ['init', '-q'], { timeout: 30_000 });
  return { repo, sha: commitAll(repo, 'fixture') };
}

test('parseTag: release tag, test tag, and every malformed shape', () => {
  assert.deepEqual(parseTag('wiki-pages--v1.0.0'), { plugin: 'wiki-pages', version: '1.0.0', isTest: false, testNumber: null });
  assert.deepEqual(parseTag('test-port--v1.0.3-test.12'), { plugin: 'test-port', version: '1.0.3', isTest: true, testNumber: 12 });
  for (const bad of [
    '', 'v1.0.0', 'casework-v1.0.0', 'casework--1.0.0', 'casework--v1.0', 'casework--v1.0.0.0', 'casework--v01.0.0',
    'casework--v1.0.0-rc.1', 'casework--v1.0.0-test', 'casework--v1.0.0-test.', 'casework--v1.0.0-test.01', 'casework--v1.0.0+build',
    'Casework--v1.0.0', 'casework/x--v1.0.0', '../casework--v1.0.0', 'casework--v1.0.0 ', ' casework--v1.0.0', 'casework--v1.0.0\n', '-casework--v1.0.0', 'casework---v1.0.0',
  ]) {
    assert.throws(() => parseTag(bad), UsageError, `should reject ${JSON.stringify(bad)}`);
  }
  assert.throws(() => parseTag(undefined), UsageError);
});

test('extractChangelogSection: exact version heading, both heading styles, stops at the next heading', () => {
  const text = '# Changelog\n\n## 1.0.10 LTS - 2026-02-01\n\n- ten\n\n## 1.0.1 LTS (2026-01-01)\n\n- one\n- more\n\n## Earlier versions\n\n- x\n';
  assert.equal(extractChangelogSection(text, '1.0.1'), '- one\n- more');
  assert.equal(extractChangelogSection(text, '1.0.10'), '- ten');
  assert.equal(extractChangelogSection(text, '1.0'), null);
  assert.equal(extractChangelogSection(text, '2.0.0'), null);
  assert.equal(extractChangelogSection('## 1.0.0\r\n\r\n- crlf\r\n', '1.0.0'), '- crlf');
  assert.equal(extractChangelogSection('## 1.0.0 LTS\n\n## 0.9.0\n- a\n', '1.0.0'), null, 'an empty section counts as missing');
  assert.equal(extractChangelogSection('## 1.0.0\n- last section runs to the end\n', '1.0.0'), '- last section runs to the end');
});

test('planRelease: release tag lists the plugin ZIP and the upload-capable skill ZIPs with the names build-dist uses', () => {
  const { repo, sha } = makeRepo();
  try {
    const plan = planRelease({ repo, tag: 'alpha-companion--v1.2.3', commit: 'HEAD' });
    assert.equal(plan.plugin, 'alpha-companion');
    assert.equal(plan.version, '1.2.3');
    assert.equal(plan.is_test, false);
    assert.equal(plan.sha, sha);
    assert.equal(plan.title, 'alpha-companion 1.2.3');
    // UPLOAD_CAPABLE_SKILLS order (casework, model-testing, ...), plugin ZIP first.
    assert.deepEqual(plan.assets, ['alpha-companion-1.2.3.zip', 'casework-v3.0.0-lts.zip', 'model-testing-v2.0.0-lts.zip', 'alpha-companion-install.zip']);
    assert.equal(plan.checksums_file, 'SHA256SUMS.txt');
    assert.equal(plan.notes, '- Fixed a thing.\n- Added another.\n');
  } finally { cleanup(repo); }
});

test('planRelease: a plugin without upload-capable skills ships only its plugin ZIP (aidd-orchestrator is Claude Code only)', () => {
  const { repo } = makeRepo();
  try {
    const plan = planRelease({ repo, tag: 'aidd-orchestrator--v1.0.0', commit: 'HEAD' });
    assert.deepEqual(plan.assets, ['aidd-orchestrator-1.0.0.zip', 'aidd-orchestrator-install.zip']);
  } finally { cleanup(repo); }
});

test('planRelease: a commit without installers/ (an LTS branch cut earlier) has no install ZIP and install_package is false', () => {
  const { repo } = makeRepo(() => {});
  try {
    assert.equal(planRelease({ repo, tag: 'alpha-companion--v1.2.3', commit: 'HEAD' }).install_package, true);
  } finally { cleanup(repo); }
  const old = makeRepo((r) => rmSync(join(r, 'installers'), { recursive: true }));
  try {
    for (const tag of ['alpha-companion--v1.2.3', 'alpha-companion--v1.2.3-test.1']) {
      const plan = planRelease({ repo: old.repo, tag, commit: 'HEAD' });
      assert.equal(plan.install_package, false);
      assert.deepEqual(plan.assets, ['alpha-companion-1.2.3.zip', 'casework-v3.0.0-lts.zip', 'model-testing-v2.0.0-lts.zip']);
    }
    assert.deepEqual(planRelease({ repo: old.repo, tag: 'aidd-orchestrator--v1.0.0', commit: 'HEAD' }).assets, ['aidd-orchestrator-1.0.0.zip']);
  } finally { cleanup(old.repo); }
});

test('release-plan CLI: install_package=false in the GitHub output for a commit without installers/', () => {
  const { repo } = makeRepo((r) => rmSync(join(r, 'installers'), { recursive: true }));
  try {
    const out = join(repo, 'gh-output.txt');
    const r = cli('--tag', 'alpha-companion--v1.2.3', '--repo', repo, '--commit', 'HEAD', '--github-output', out);
    assert.equal(r.status, 0, r.stderr);
    const lines = readFileSync(out, 'utf8').split('\n');
    assert.ok(lines.includes('install_package=false'), lines.join('\n'));
    assert.ok(lines.includes('assets=alpha-companion-1.2.3.zip casework-v3.0.0-lts.zip model-testing-v2.0.0-lts.zip'));
  } finally { cleanup(repo); }
});

test('planRelease: skill ZIP names use the version in SKILL.md, not the plugin version', () => {
  const { repo } = makeRepo();
  try {
    const plan = planRelease({ repo, tag: 'beta-content--v0.1.0', commit: 'HEAD' });
    assert.deepEqual(plan.assets, ['beta-content-0.1.0.zip', 'author-voice-v2.0.1-lts.zip', 'wiki-pages-v1.2.1-lts.zip', 'beta-content-install.zip']);
  } finally { cleanup(repo); }
});

test('planRelease: a test tag is flagged, titled, and its notes start with the "do not publish" line', () => {
  const { repo } = makeRepo();
  try {
    const plan = planRelease({ repo, tag: 'alpha-companion--v1.2.3-test.2', commit: 'HEAD' });
    assert.equal(plan.is_test, true);
    assert.equal(plan.version, '1.2.3');
    assert.equal(plan.title, 'alpha-companion 1.2.3 (test 2)');
    assert.deepEqual(plan.assets, ['alpha-companion-1.2.3.zip', 'casework-v3.0.0-lts.zip', 'model-testing-v2.0.0-lts.zip', 'alpha-companion-install.zip']);
    assert.match(plan.notes, /^\*\*Test release, do not publish\.\*\*/);
    assert.match(plan.notes, /- Fixed a thing\./);
  } finally { cleanup(repo); }
});

test('planRelease: files come from the commit, not from the working tree', () => {
  const { repo } = makeRepo();
  try {
    put(repo, 'plugins/alpha-companion/.claude-plugin/plugin.json', JSON.stringify({ name: 'alpha-companion', version: '9.9.9' }));
    put(repo, 'plugins/alpha-companion/CHANGELOG.md', '## 1.2.3\n\n- uncommitted edit\n');
    const plan = planRelease({ repo, tag: 'alpha-companion--v1.2.3', commit: 'HEAD' });
    assert.match(plan.notes, /Fixed a thing/);
    assert.doesNotMatch(plan.notes, /uncommitted/);
  } finally { cleanup(repo); }
});

test('planRelease: the commit defaults to the tag and a missing tag is a failed check', () => {
  const { repo, sha } = makeRepo();
  try {
    assert.throws(() => planRelease({ repo, tag: 'alpha-companion--v1.2.3' }), ReleaseCheckError);
    git(repo, ['-c', 'tag.gpgSign=false', '-c', 'user.name=fixture', '-c', 'user.email=f@example.invalid', 'tag', '-a', '-m', 'm', 'alpha-companion--v1.2.3', sha]);
    assert.equal(planRelease({ repo, tag: 'alpha-companion--v1.2.3' }).sha, sha, 'an annotated tag resolves to its commit');
  } finally { cleanup(repo); }
});

test('planRelease: unknown plugin, version mismatch and a missing or empty CHANGELOG section are release check failures', () => {
  const { repo } = makeRepo((r) => {
    put(r, 'plugins/beta-content/CHANGELOG.md', CHANGELOG('0.0.9'));
    put(r, 'plugins/aidd-orchestrator/CHANGELOG.md', '# Changelog\n\n## 1.0.0 LTS\n\n## 0.9.0\n\n- old\n');
  });
  try {
    assert.throws(() => planRelease({ repo, tag: 'nope--v1.0.0', commit: 'HEAD' }), (e) => e instanceof ReleaseCheckError && /unknown plugin "nope"/.test(e.message));
    assert.throws(() => planRelease({ repo, tag: 'alpha-companion--v1.2.4', commit: 'HEAD' }), (e) => e instanceof ReleaseCheckError && /differs from plugin\.json version 1\.2\.3/.test(e.message));
    assert.throws(() => planRelease({ repo, tag: 'alpha-companion--v1.2.4-test.1', commit: 'HEAD' }), ReleaseCheckError, 'a test tag needs the same version as plugin.json');
    assert.throws(() => planRelease({ repo, tag: 'beta-content--v0.1.0', commit: 'HEAD' }), (e) => e instanceof ReleaseCheckError && /no non-empty section for version 0\.1\.0/.test(e.message));
    assert.throws(() => planRelease({ repo, tag: 'aidd-orchestrator--v1.0.0', commit: 'HEAD' }), (e) => e instanceof ReleaseCheckError && /no non-empty section/.test(e.message), 'empty section');
    assert.throws(() => planRelease({ repo, tag: 'alpha-companion--v1.2.3', commit: 'no-such-rev' }), ReleaseCheckError);
  } finally { cleanup(repo); }
});

test('planRelease: no CHANGELOG file, or a skill ZIP without metadata.version, fails', () => {
  const noLog = makeRepo((r) => { cleanup(join(r, 'plugins/beta-content/CHANGELOG.md')); });
  const noVersion = makeRepo((r) => { put(r, 'plugins/beta-content/skills/wiki-pages/SKILL.md', '---\nname: wiki-pages\ndescription: x\n---\n'); });
  try {
    assert.throws(() => planRelease({ repo: noLog.repo, tag: 'beta-content--v0.1.0', commit: 'HEAD' }), (e) => e instanceof ReleaseCheckError && /CHANGELOG\.md does not exist/.test(e.message));
    assert.throws(() => planRelease({ repo: noVersion.repo, tag: 'beta-content--v0.1.0', commit: 'HEAD' }), (e) => e instanceof ReleaseCheckError && /no metadata\.version/.test(e.message));
  } finally { cleanup(noLog.repo); cleanup(noVersion.repo); }
});

test('CLI: exit 0 with JSON, notes file and GITHUB_OUTPUT lines', () => {
  const { repo, sha } = makeRepo();
  const out = tempDir('devran-release-out-');
  try {
    const notes = join(out, 'notes.md');
    const gho = join(out, 'gho.txt');
    const r = cli('--tag', 'alpha-companion--v1.2.3-test.1', '--repo', repo, '--commit', 'HEAD', '--notes', notes, '--github-output', gho);
    assert.equal(r.status, 0, r.stderr);
    const plan = JSON.parse(r.stdout);
    assert.equal(plan.sha, sha);
    assert.equal('notes' in plan, false, 'notes go to the file, not to stdout');
    assert.match(readFileSync(notes, 'utf8'), /^\*\*Test release, do not publish\.\*\*/);
    assert.equal(readFileSync(gho, 'utf8'), [
      'plugin=alpha-companion', 'version=1.2.3', 'is_test=true', `sha=${sha}`, 'title=alpha-companion 1.2.3 (test 1)',
      'assets=alpha-companion-1.2.3.zip casework-v3.0.0-lts.zip model-testing-v2.0.0-lts.zip alpha-companion-install.zip', 'install_package=true', 'checksums_file=SHA256SUMS.txt', '',
    ].join('\n'));
  } finally { cleanup(repo); cleanup(out); }
});

test('CLI: exit 2 for usage errors and malformed tags, exit 1 for failed checks; no output files are written then', () => {
  const { repo } = makeRepo();
  const out = tempDir('devran-release-out-');
  try {
    const notes = join(out, 'notes.md');
    const common = ['--repo', repo, '--commit', 'HEAD', '--notes', notes];
    assert.equal(cli().status, 2, 'no --tag');
    assert.equal(cli('--tag').status, 2, 'missing value');
    assert.equal(cli('--bogus', 'x').status, 2, 'unknown argument');
    assert.equal(cli('--tag', 'casework-1.0.0', ...common).status, 2, 'malformed tag');
    assert.equal(cli('--tag', 'nope--v1.0.0', ...common).status, 1, 'unknown plugin');
    assert.equal(cli('--tag', 'alpha-companion--v1.2.4', ...common).status, 1, 'version mismatch');
    assert.equal(existsSync(notes), false);
  } finally { cleanup(repo); cleanup(out); }
});
