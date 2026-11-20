import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ASSUMED_USER_LENGTH, PATH_LIMIT, PATH_MARGIN, estimateMarketplaceClone, formatSummary, groupOf, installedGroup, judge, measureTree, missingInstalledGroups } from '../../scripts/lib/pathmeasure.mjs';
import { WINDOWS_ASSUMED_USER_LENGTH, WINDOWS_PATH_LIMIT, WINDOWS_PATH_PREFIX_TEMPLATE, WINDOWS_PATH_SAFETY_MARGIN } from '../../scripts/lib/checks.mjs';
import { commitAll, git } from '../../scripts/lib/common.mjs';
import { cleanup, makeTree, put, tempDir } from './fixtures.mjs';

const SCRIPT = fileURLToPath(new URL('../../scripts/measure-install-paths.mjs', import.meta.url));

function plugins(dir) {
  const root = join(dir, 'plugins');
  put(root, 'cache/devran/alpha/1.0.0/README.md');
  put(root, 'cache/devran/alpha/1.0.0/skills/model-testing/references/a-long-file-name.md');
  put(root, 'cache/devran/beta/2.0.0/x.md');
  put(root, 'installed_plugins.json', '{}');
  mkdirSync(join(root, 'marketplaces', 'devran'), { recursive: true });
  return root;
}

const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, GITHUB_STEP_SUMMARY: '' } });

test('groupOf: cache/<marketplace>/<plugin>, marketplaces/<name>, otherwise the top-level name', () => {
  assert.equal(groupOf(['cache', 'devran', 'alpha', '1.0.0', 'a.md'].join(sep)), 'cache/devran/alpha');
  assert.equal(groupOf(['marketplaces', 'devran', 'plugins', 'a'].join(sep)), 'marketplaces/devran');
  assert.equal(groupOf('installed_plugins.json'), 'installed_plugins.json');
  assert.equal(groupOf('cache'), null);
  assert.equal(groupOf(['cache', 'devran'].join(sep)), null);
  assert.equal(groupOf('marketplaces'), null);
});

test('measureTree: one record per group with entry count, prefix length and the longest absolute path', () => {
  const dir = tempDir();
  try {
    const root = plugins(dir);
    const groups = measureTree(root);
    assert.deepEqual(groups.map((g) => g.group), ['cache/devran/alpha', 'cache/devran/beta', 'installed_plugins.json', 'marketplaces/devran']);
    const alpha = groups.find((g) => g.group === 'cache/devran/alpha');
    const rel = 'cache/devran/alpha/1.0.0/skills/model-testing/references/a-long-file-name.md';
    assert.equal(alpha.longest.rel, rel);
    assert.equal(alpha.longest.len, join(root, ...rel.split('/')).length);
    assert.equal(alpha.prefix, join(root, 'cache', 'devran', 'alpha', '1.0.0').length + 1);
    assert.equal(groups.find((g) => g.group === 'installed_plugins.json').prefix, join(root, 'installed_plugins.json').length + 1);
    assert.equal(groups.find((g) => g.group === 'marketplaces/devran').entries, 1); // the empty dir itself
  } finally { cleanup(dir); }
});

test('judge: fails when path + margin reaches the limit, passes one below', () => {
  const g = (len) => [{ group: 'g', entries: 1, prefix: 10, longest: { len, rel: 'x' } }];
  assert.equal(judge(g(219)).failures.length, 0);
  assert.equal(judge(g(220)).failures.length, 1); // 220 + 40 = 260
  assert.equal(judge(g(220), { limit: 300 }).failures.length, 0);
});

test('judge: the normalised length adds the missing user-name characters and can fail on its own', () => {
  const g = [{ group: 'g', entries: 1, prefix: 10, longest: { len: 215, rel: 'x' } }];
  const j = judge(g, { userLength: 11 });
  assert.equal(j.extra, ASSUMED_USER_LENGTH - 11);
  assert.equal(j.rows[0].normalised, 215 + 9);
  assert.equal(j.rows[0].over, false);
  assert.equal(j.rows[0].overNormalised, true); // 224 + 40 >= 260
  assert.equal(j.failures.length, 1);
  assert.equal(judge(g, { userLength: 30 }).extra, 0); // longer real user names are never subtracted
  assert.equal(judge(g, { userLength: null }).failures.length, 0);
});

test('estimateMarketplaceClone: prefix + repo-relative path of the longest file', () => {
  const g = estimateMarketplaceClone('C:\\r\\plugins', 'devran', ['plugins/a/x.md', 'plugins/a/much/longer/y.md']);
  const prefix = join('C:\\r\\plugins', 'marketplaces', 'devran') + sep;
  assert.equal(g.prefix, prefix.length);
  assert.equal(g.longest.rel, 'plugins/a/much/longer/y.md');
  assert.equal(g.longest.len, prefix.length + 'plugins/a/much/longer/y.md'.length);
  assert.equal(g.entries, 2);
  assert.match(g.group, /^estimate: marketplaces\/devran/);
});

test('formatSummary: markdown table naming prefix, longest path, verdict and the longest entry', () => {
  const j = judge([{ group: 'cache/devran/a', entries: 3, prefix: 40, longest: { len: 230, rel: 'deep/file.md' } }], { userLength: 11 });
  const text = formatSummary(j, { root: '/r/plugins', userLength: 11 });
  assert.match(text, /^### Windows install path budget/);
  assert.match(text, /\| cache\/devran\/a \| 3 \| 40 \| 230 \| 239 \| FAIL \| `deep\/file\.md` \|/);
  assert.match(formatSummary(judge([], {}), { root: '/r', userLength: null }), /not computed/);
});

test('measure-install-paths CLI --measure-only: exit 0 within budget, 1 over budget (with the offending entry), 2 for an empty or missing root', () => {
  const dir = tempDir();
  try {
    const root = plugins(dir);
    const ok = run('--measure-only', '--root', root, '--user-length', '11');
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /\| cache\/devran\/alpha \| 7 \|/);
    assert.match(ok.stdout, /summary: PASS, longest path \d+ chars/);
    put(root, `cache/devran/beta/2.0.0/${'d/'.repeat(120)}z.md`);
    const bad = run('--measure-only', '--root', root, '--user-length', '11');
    assert.equal(bad.status, 1);
    assert.match(bad.stdout, /^FAIL cache\/devran\/beta: \d+ chars/m);
    assert.match(bad.stdout, /summary: FAIL \(1\)/);
    mkdirSync(join(dir, 'empty'));
    assert.equal(run('--measure-only', '--root', join(dir, 'empty')).status, 2);
    assert.equal(run('--measure-only', '--root', join(dir, 'missing')).status, 2);
  } finally { cleanup(dir); }
});

test('measure-install-paths CLI: refuses to install into a non-empty plugins dir and without --repo/--sha', () => {
  const dir = tempDir();
  try {
    const config = join(dir, 'config');
    put(config, 'plugins/installed_plugins.json', '{}');
    const sha = 'a'.repeat(40);
    const r = spawnSync(process.execPath, [SCRIPT, '--repo', dir, '--sha', sha], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, CLAUDE_CONFIG_DIR: config } });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /refusing to install into a non-empty plugins dir/);
    assert.equal(run().status, 2);
  } finally { cleanup(dir); }
});

test('measure-install-paths CLI: refuses the default config dir outside GitHub Actions (never touches ~/.claude)', () => {
  const env = { ...process.env, GITHUB_STEP_SUMMARY: '' };
  delete env.CLAUDE_CONFIG_DIR;
  delete env.GITHUB_ACTIONS;
  const r = spawnSync(process.execPath, [SCRIPT, '--repo', '.', '--sha', 'b'.repeat(40)], { encoding: 'utf8', timeout: 60_000, env });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /refusing to install into the default config dir outside GitHub Actions/);
});

test('the path budget has one definition: pathmeasure uses the check-packages constants', () => {
  assert.equal(PATH_LIMIT, WINDOWS_PATH_LIMIT);
  assert.equal(PATH_MARGIN, WINDOWS_PATH_SAFETY_MARGIN);
  assert.equal(ASSUMED_USER_LENGTH, WINDOWS_ASSUMED_USER_LENGTH);
  assert.equal(WINDOWS_PATH_PREFIX_TEMPLATE.split('\\')[2].length, ASSUMED_USER_LENGTH, 'the template stretches the user name to the assumed length');
});

test('missingInstalledGroups: names every plugin without a cache/<marketplace>/<plugin> group', () => {
  const dir = tempDir();
  try {
    const groups = measureTree(plugins(dir)); // alpha and beta are installed, marketplaces/devran is only a clone dir
    assert.equal(installedGroup('devran', 'alpha'), 'cache/devran/alpha');
    assert.deepEqual(missingInstalledGroups(groups, 'devran', ['alpha', 'beta']), []);
    assert.deepEqual(missingInstalledGroups(groups, 'devran', ['alpha', 'gamma', 'delta']), ['gamma', 'delta']);
    assert.deepEqual(missingInstalledGroups(groups, 'other', ['alpha']), ['alpha'], 'another marketplace does not count');
    assert.deepEqual(missingInstalledGroups([], 'devran', ['alpha']), ['alpha']);
  } finally { cleanup(dir); }
});

// CLI runs with a fake claude: it records an install by creating cache/devran/<plugin>/1.0.0/ in CLAUDE_CONFIG_DIR.
// FAKE_ADD_FAIL=1 makes `marketplace add` exit 1; FAKE_SKIP=<plugin> (or *) makes that plugin's install exit 0 without installing anything.
const FAKE_CLAUDE = (execPath) => `#!${execPath}
const { mkdirSync, writeFileSync } = require('node:fs');
const [, , a, b, c] = process.argv;
if (a === '--version') { console.log('9.9.9 (Claude Code)'); process.exit(0); }
if (b === 'marketplace') process.exit(process.env.FAKE_ADD_FAIL ? 1 : 0);
if (b === 'install') {
  const name = c.split('@')[0];
  if (process.env.FAKE_SKIP === '*' || name === process.env.FAKE_SKIP) process.exit(0);
  const dir = require('node:path').join(process.env.CLAUDE_CONFIG_DIR, 'plugins', 'cache', 'devran', name, '1.0.0');
  mkdirSync(dir, { recursive: true });
  writeFileSync(require('node:path').join(dir, 'README.md'), 'x');
  process.exit(0);
}
process.exit(1);
`;

function installRun(fakeEnv, fn) {
  const dir = tempDir();
  try {
    const repo = makeTree(join(dir, 'repo'));
    git(repo, ['init', '-q'], { timeout: 30_000 });
    const sha = commitAll(repo, 'fixture');
    const stub = join(dir, 'claude-fake.js');
    writeFileSync(stub, FAKE_CLAUDE(process.execPath));
    chmodSync(stub, 0o755);
    const config = join(dir, 'config');
    mkdirSync(config);
    const r = spawnSync(process.execPath, [SCRIPT, '--repo', repo, '--sha', sha, '--tmp', dir], {
      encoding: 'utf8', timeout: 90_000, env: { ...process.env, GITHUB_STEP_SUMMARY: '', CLAUDE_BIN: stub, CLAUDE_CONFIG_DIR: config, ...fakeEnv },
    });
    return fn(r);
  } finally { cleanup(dir); }
}
const POSIX_ONLY = process.platform === 'win32' ? 'the fake claude is a shebang script' : false;

test('measure-install-paths CLI: a failed `marketplace add` exits 1 (an install failure), not 2', { skip: POSIX_ONLY }, () => {
  installRun({ FAKE_ADD_FAIL: '1' }, (r) => {
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /marketplace add <catalog>: exit 1/);
    assert.match(r.stderr, /marketplace add failed/);
  });
});

test('measure-install-paths CLI: every plugin installed with a cache group passes; one without a group fails with exit 1', { skip: POSIX_ONLY }, () => {
  installRun({}, (r) => {
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /\| cache\/devran\/beta-content \|/);
    assert.match(r.stdout, /summary: PASS/);
  });
  installRun({ FAKE_SKIP: 'beta-content' }, (r) => {
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /^FAIL beta-content: installed, but no cache\/devran\/beta-content group under /m);
    assert.doesNotMatch(r.stdout, /^FAIL alpha-companion/m);
    assert.match(r.stdout, /summary: FAIL \(1\)/);
  });
});

test('measure-install-paths CLI: when no plugin leaves anything behind, every plugin is reported and the exit is 1, not 2', { skip: POSIX_ONLY }, () => {
  installRun({ FAKE_SKIP: '*' }, (r) => {
    assert.equal(r.status, 1, r.stdout + r.stderr);
    for (const n of ['alpha-companion', 'beta-content', 'aidd-orchestrator']) assert.match(r.stdout, new RegExp(`^FAIL ${n}: installed, but no cache/devran/${n} group`, 'm'));
    assert.match(r.stdout, /summary: FAIL \(3\)/);
  });
});
