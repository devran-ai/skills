import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildFromTree } from '../../scripts/lib/build.mjs';
import { commitAll, discover, git, run, tagPlugin } from '../../scripts/lib/common.mjs';
import { nodeVersionOk } from '../../scripts/lib/require-node.mjs';
import { readZip } from '../../scripts/lib/zip.mjs';
import { FIXED_DATE, cleanup, makeTree, put, tempDir } from './fixtures.mjs';

function withBuild(fn, treeOpts) {
  const dir = tempDir();
  try {
    const tree = makeTree(join(dir, 'tree'), treeOpts);
    return fn({ dir, tree, out: join(dir, 'out') });
  } finally { cleanup(dir); }
}

test('builds plugin ZIPs and skill ZIPs for upload-capable skills only', () => {
  withBuild(({ tree, out }) => {
    buildFromTree(tree, out, { mtime: FIXED_DATE });
    assert.deepEqual(readdirSync(out).sort(), [
      'SHA256SUMS.txt',
      'aidd-orchestrator-1.0.0.zip',
      'alpha-companion-1.2.3.zip',
      'author-voice-v2.0.1-lts.zip',
      'beta-content-0.1.0.zip',
      'casework-v3.0.0-lts.zip',
      'model-testing-v2.0.0-lts.zip',
      'wiki-pages-v1.2.1-lts.zip',
    ]);
    assert.ok(!readdirSync(out).some((n) => n.startsWith('aidd-orchestrator-v')), 'no aidd-orchestrator skill ZIP');
  });
});

test('plugin ZIP layout: root folder, explicit directories, LICENSE and NOTICE at root, exec bit kept', () => {
  // Release ZIPs are built on Linux (docs/ci.md); Windows has no exec bit, so only the layout is asserted there.
  withBuild(({ tree, out }) => {
    buildFromTree(tree, out, { mtime: FIXED_DATE });
    const entries = readZip(readFileSync(join(out, 'alpha-companion-1.2.3.zip')));
    const names = entries.map((e) => e.name);
    assert.equal(names[0], 'alpha-companion/');
    for (const n of ['alpha-companion/LICENSE.txt', 'alpha-companion/NOTICE.txt', 'alpha-companion/.claude-plugin/', 'alpha-companion/.claude-plugin/plugin.json', 'alpha-companion/skills/model-testing/references/']) {
      assert.ok(names.includes(n), `missing ${n}`);
    }
    assert.ok(names.every((n) => n.startsWith('alpha-companion/')), 'everything under the root folder');
    if (process.platform !== 'win32') assert.equal(entries.find((e) => e.name === 'alpha-companion/scripts/run.sh').mode, 0o755);
    assert.equal(entries.find((e) => e.name === 'alpha-companion/README.md').mode, 0o644);
  });
});

test('skill ZIP root is the skill folder with the skill contents', () => {
  withBuild(({ tree, out }) => {
    buildFromTree(tree, out, { mtime: FIXED_DATE });
    const names = readZip(readFileSync(join(out, 'model-testing-v2.0.0-lts.zip'))).map((e) => e.name);
    assert.deepEqual(names, ['model-testing/', 'model-testing/LICENSE.txt', 'model-testing/NOTICE.txt', 'model-testing/SKILL.md', 'model-testing/references/', 'model-testing/references/a.md']);
  });
});

test('SHA256SUMS.txt is sorted, "sha256  filename", and matches the ZIP bytes', () => {
  withBuild(({ tree, out }) => {
    buildFromTree(tree, out, { mtime: FIXED_DATE });
    const lines = readFileSync(join(out, 'SHA256SUMS.txt'), 'utf8').trimEnd().split('\n');
    const files = lines.map((l) => l.split('  ')[1]);
    assert.deepEqual(files, [...files].sort());
    assert.equal(lines.length, 7);
    for (const l of lines) {
      const [sum, file] = l.split('  ');
      assert.match(sum, /^[0-9a-f]{64}$/);
      assert.equal(createHash('sha256').update(readFileSync(join(out, file))).digest('hex'), sum);
    }
  });
});

test('two builds of the same tree and timestamp are byte-identical', () => {
  withBuild(({ dir, tree }) => {
    buildFromTree(tree, join(dir, 'o1'), { mtime: FIXED_DATE });
    buildFromTree(tree, join(dir, 'o2'), { mtime: FIXED_DATE });
    assert.equal(readFileSync(join(dir, 'o1', 'SHA256SUMS.txt'), 'utf8'), readFileSync(join(dir, 'o2', 'SHA256SUMS.txt'), 'utf8'));
    for (const f of readdirSync(join(dir, 'o1'))) {
      assert.ok(readFileSync(join(dir, 'o1', f)).equals(readFileSync(join(dir, 'o2', f))), `${f} differs`);
    }
  });
});

test('a content change or a different timestamp changes the ZIP', () => {
  withBuild(({ dir, tree }) => {
    buildFromTree(tree, join(dir, 'o1'), { mtime: FIXED_DATE });
    put(tree, 'plugins/alpha-companion/README.md', '# changed\n');
    buildFromTree(tree, join(dir, 'o2'), { mtime: FIXED_DATE });
    buildFromTree(tree, join(dir, 'o3'), { mtime: new Date('2027-01-01T00:00:00Z') });
    const sum = (o) => readFileSync(join(dir, o, 'SHA256SUMS.txt'), 'utf8').split('\n').find((l) => l.includes('alpha-companion-1.2.3.zip'));
    assert.notEqual(sum('o1'), sum('o2'));
    assert.notEqual(sum('o2'), sum('o3'));
  });
});

test('refuses an --out dir holding foreign files, and replaces stale build output', () => {
  withBuild(({ dir, tree, out }) => {
    put(out, 'notes.txt', 'mine\n');
    assert.throws(() => buildFromTree(tree, out, { mtime: FIXED_DATE }), /not build output/);
    cleanup(out);
    put(out, 'stale-1.0.0.zip', 'old');
    buildFromTree(tree, out, { mtime: FIXED_DATE });
    assert.ok(!readdirSync(out).includes('stale-1.0.0.zip'));
  });
});

// Creating a symlink on Windows needs Developer Mode or an elevated process (EPERM otherwise).
test('refuses symlinks', { skip: process.platform === 'win32' ? 'symlink creation needs Developer Mode on Windows (EPERM)' : false }, () => {
  withBuild(({ tree, out }) => {
    symlinkSync('README.md', join(tree, 'plugins', 'alpha-companion', 'link.md'));
    assert.throws(() => buildFromTree(tree, out, { mtime: FIXED_DATE }), /symlinks are not supported/);
  });
});

test('refuses a missing upload-capable skill', () => {
  withBuild(({ tree, out }) => {
    cleanup(join(tree, 'plugins', 'beta-content', 'skills', 'author-voice'));
    assert.throws(() => buildFromTree(tree, out, { mtime: FIXED_DATE }), /author-voice.*found 0 times/);
  });
});

test('Node version gate: 22.2.0 (zlib.crc32) or later', () => {
  assert.equal(nodeVersionOk('22.2.0'), true);
  assert.equal(nodeVersionOk('v22.23.2'), true);
  assert.equal(nodeVersionOk('24.0.0'), true);
  assert.equal(nodeVersionOk('22.1.9'), false);
  assert.equal(nodeVersionOk('22.0.0'), false);
  assert.equal(nodeVersionOk('20.19.0'), false);
  assert.equal(typeof (process.versions.node && nodeVersionOk(process.versions.node)), 'boolean');
});

const SCRIPTS = fileURLToPath(new URL('../../scripts', import.meta.url));
const node = (script, args, env = {}) => spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, ...env } });

test('build-dist exit codes: 2 for a usage error, 1 for a build or git error, 0 on success', () => {
  const dir = tempDir();
  try {
    const repo = makeTree(join(dir, 'repo'));
    git(repo, ['init', '-q'], { timeout: 30_000 });
    commitAll(repo, 'fixture');
    for (const bad of [['--bogus'], ['--out'], ['--commit']]) {
      const r = node('build-dist.mjs', bad);
      assert.equal(r.status, 2, `${bad.join(' ')}: ${r.stderr}`);
      assert.match(r.stderr, /^error: /);
    }
    const noCommit = node('build-dist.mjs', ['--repo', repo, '--commit', 'no-such-rev', '--out', join(dir, 'o1')]);
    assert.equal(noCommit.status, 1, noCommit.stderr);
    const ok = node('build-dist.mjs', ['--repo', repo, '--out', join(dir, 'o2')]);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.ok(readdirSync(join(dir, 'o2')).includes('SHA256SUMS.txt'));
  } finally { cleanup(dir); }
});

test('every script entry point starts with the Node version guard (exit 2 on an old Node, also manifest.mjs)', () => {
  for (const f of readdirSync(SCRIPTS).filter((n) => n.endsWith('.mjs'))) {
    const imports = readFileSync(join(SCRIPTS, f), 'utf8').split('\n').filter((l) => /^import /.test(l));
    assert.match(imports[0], /^import '\.\/lib\/require-node\.mjs';/, `${f}: first import is the guard`);
  }
});

test('commitAll and tagPlugin ignore a global git config that signs commits and tags', () => {
  const dir = tempDir();
  const saved = { g: process.env.GIT_CONFIG_GLOBAL, s: process.env.GIT_CONFIG_NOSYSTEM };
  try {
    const hostile = join(dir, 'gitconfig');
    writeFileSync(hostile, '[commit]\n\tgpgsign = true\n[tag]\n\tgpgSign = true\n[gpg]\n\tprogram = /nonexistent/gpg\n');
    process.env.GIT_CONFIG_GLOBAL = hostile;
    process.env.GIT_CONFIG_NOSYSTEM = '1';
    const repo = makeTree(join(dir, 'repo'));
    git(repo, ['init', '-q'], { timeout: 30_000 });
    // Control: a plain commit under this config does fail, so the test is meaningful.
    git(repo, ['add', '.'], { timeout: 30_000 });
    const plain = spawnSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'x'], { encoding: 'utf8', timeout: 30_000 });
    assert.notEqual(plain.status, 0, 'the hostile config must break an unguarded commit');
    const sha = commitAll(repo, 'fixture');
    assert.match(sha, /^[0-9a-f]{40}$/);
    tagPlugin(repo, { name: 'alpha-companion', version: '1.2.3' }, sha, 'tester');
    assert.equal(git(repo, ['rev-parse', 'refs/tags/alpha-companion--v1.2.3^{commit}']).stdout.trim(), sha);
    assert.equal(git(repo, ['cat-file', '-t', 'refs/tags/alpha-companion--v1.2.3']).stdout.trim(), 'tag', 'annotated tag');
  } finally {
    for (const [k, v] of [['GIT_CONFIG_GLOBAL', saved.g], ['GIT_CONFIG_NOSYSTEM', saved.s]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    cleanup(dir);
  }
});

test('discover and run return only the fields their callers use (no dead fields)', () => {
  withBuild(({ tree }) => {
    const { plugins, skills } = discover(tree);
    assert.deepEqual(Object.keys(skills[0]).sort(), ['path', 'plugin', 'skill', 'version']);
    assert.deepEqual(Object.keys(plugins[0]).sort(), ['dir', 'manifest', 'name', 'path', 'version']);
  });
  assert.deepEqual(Object.keys(run(process.execPath, ['-e', '0'])).sort(), ['error', 'signal', 'status', 'stderr', 'stdout', 'timedOut']);
});
