import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import {
  ALLOWED_DIFFERENCES, buildCatalog, checkRecordSha, compareTrees, installedRecord, isDependencyFailure, loadOutcome,
  parsePluginList, realConfigHashes,
} from '../../scripts/lib/parity.mjs';
import { cleanup, put, tempDir } from './fixtures.mjs';

// These tests never run an install. compareTrees spawns scripts/manifest.mjs (a leaf script) with a timeout.
function pair(fn) {
  const dir = tempDir();
  try {
    const expected = join(dir, 'expected');
    const actual = join(dir, 'actual');
    for (const root of [expected, actual]) {
      put(root, '.claude-plugin/plugin.json', '{}\n');
      put(root, 'skills/a/SKILL.md', 'a\n');
      put(root, 'run.sh', '#!/bin/sh\n', 0o755);
    }
    return fn({ dir, expected, actual });
  } finally { cleanup(dir); }
}

test('the allowed-differences list is explicit and currently only .in_use', () => {
  assert.deepEqual(ALLOWED_DIFFERENCES, ['.in_use']);
});

test('identical trees compare as same', () => {
  pair(({ expected, actual }) => {
    const r = compareTrees(expected, actual);
    assert.equal(r.status, 'same');
    assert.deepEqual(r.excluded, []);
  });
});

test('an .in_use dir only in the installed tree is an allowed difference and is printed', () => {
  pair(({ expected, actual }) => {
    put(actual, '.in_use/marker', 'x');
    const r = compareTrees(expected, actual);
    assert.equal(r.status, 'same');
    assert.deepEqual(r.excluded, ['.in_use']);
  });
});

test('any other extra, missing or changed file is a difference', () => {
  pair(({ expected, actual }) => {
    put(actual, 'extra.txt', 'x');
    const r = compareTrees(expected, actual);
    assert.equal(r.status, 'different');
    assert.match(r.diff, /\+f 644 [0-9a-f]{64} extra\.txt/);
  });
  pair(({ expected, actual }) => {
    put(actual, 'skills/a/SKILL.md', 'changed\n');
    assert.equal(compareTrees(expected, actual).status, 'different');
  });
  pair(({ expected, actual }) => {
    put(expected, 'only-in-zip.txt', 'x');
    const r = compareTrees(expected, actual);
    assert.equal(r.status, 'different');
    assert.match(r.diff, /-f 644 [0-9a-f]{64} only-in-zip\.txt/);
  });
});

test('a file named like an allowed path but nested elsewhere is still a difference', () => {
  pair(({ expected, actual }) => {
    put(actual, 'skills/a/.in_use/x', 'x'); // only the root-level .in_use is allowed
    assert.equal(compareTrees(expected, actual).status, 'different');
  });
});

test('exec bit difference fails, unless the platform skips mode comparison', { skip: process.platform === 'win32' }, () => {
  pair(({ expected, actual }) => {
    put(actual, 'run.sh', '#!/bin/sh\n', 0o644);
    assert.equal(compareTrees(expected, actual).status, 'different');
    assert.equal(compareTrees(expected, actual, { noMode: true }).status, 'same');
  });
});

test('a missing directory is reported as an error, not as same', () => {
  pair(({ dir, expected }) => {
    const r = compareTrees(expected, join(dir, 'nope'));
    assert.equal(r.status, 'error');
  });
});

test('buildCatalog: git-subdir sources pinned by sha and tag, no version field, cross-marketplace allowance derived', () => {
  const sha = 'a'.repeat(40);
  const c = buildCatalog({
    repoUrl: 'file:///tmp/clone', sha,
    plugins: [
      { name: 'one', version: '1.0.0' },
      { name: 'two', version: '2.1.0', dependencies: [{ name: 'dep', marketplace: 'Other' }] },
    ],
  });
  assert.equal(c.name, 'devran');
  assert.deepEqual(c.allowCrossMarketplaceDependenciesOn, ['Other']);
  assert.deepEqual(c.plugins[0].source, { source: 'git-subdir', url: 'file:///tmp/clone', path: 'plugins/one', ref: 'one--v1.0.0', sha });
  for (const p of c.plugins) assert.ok(!('version' in p) && !('version' in p.source));
  const none = buildCatalog({ repoUrl: 'file:///x', sha, plugins: [{ name: 'one', version: '1.0.0' }] });
  assert.ok(!('allowCrossMarketplaceDependenciesOn' in none));
});

test('installed record: sha must equal the pinned sha', () => {
  const sha = 'b'.repeat(40);
  const json = { version: 2, plugins: { 'one@devran': [{ scope: 'user', version: '1.0.0', gitCommitSha: sha }] } };
  const rec = installedRecord(json, 'one');
  assert.equal(checkRecordSha(rec, sha), null);
  assert.match(checkRecordSha({ ...rec, gitCommitSha: 'c'.repeat(40) }, sha), /!=/);
  assert.match(checkRecordSha({ scope: 'user' }, sha), /\(missing\)/);
  assert.equal(installedRecord(json, 'two'), null);
  assert.match(checkRecordSha(null, sha), /no installed_plugins.json record/);
});

test('plugin list parsing and load outcome (dependency failures are distinguished)', () => {
  const text = [
    'Installed plugins:', '',
    '  ❯ good@devran', '    Version: 1.0.0', '    Scope: user', '    Status: ✔ enabled', '',
    '  ❯ needs-dep@devran', '    Version: 1.0.4', '    Scope: user', '    Status: ✘ failed to load',
    '    Error: Dependency "infinity-authoring@Pega" is not installed — run `claude plugin install infinity-authoring@Pega`', '',
    '  ❯ broken@devran', '    Version: 1.0.0', '    Status: ✘ failed to load', '    Error: manifest is invalid',
  ].join('\n');
  const list = parsePluginList(text);
  assert.deepEqual(list.map((e) => e.id), ['good@devran', 'needs-dep@devran', 'broken@devran']);
  assert.equal(loadOutcome(list[0]), 'loaded');
  assert.equal(loadOutcome(list[1], ['infinity-authoring']), 'dependency');
  assert.equal(loadOutcome(list[2], ['infinity-authoring']), 'failed');
  assert.equal(loadOutcome(undefined), 'unknown');
  assert.equal(isDependencyFailure('Dependency "x" missing', []), true);
  assert.equal(isDependencyFailure('disk full', ['x']), false);
});

test('realConfigHashes reports absent files and is stable for the same content', () => {
  const dir = tempDir();
  try {
    assert.deepEqual(realConfigHashes(dir), { 'installed_plugins.json': 'absent', 'known_marketplaces.json': 'absent' });
    put(dir, '.claude/plugins/installed_plugins.json', '{}\n');
    const a = realConfigHashes(dir);
    assert.match(a['installed_plugins.json'], /^[0-9a-f]{64}$/);
    assert.deepEqual(realConfigHashes(dir), a);
  } finally { cleanup(dir); }
});
