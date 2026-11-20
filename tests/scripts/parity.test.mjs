import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chmodSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_DIFFERENCES, buildCatalog, checkRecordSha, classifyLoad, compareProblem, compareTrees, decidePlugin, exitCodeFor,
  installedRecord, namesMissingDependency, parsePluginList, realConfigHashes, skillZipFor, skillZipDecision,
} from '../../scripts/lib/parity.mjs';
import { commitAll, git } from '../../scripts/lib/common.mjs';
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
    assert.match(r.diff, /\+f (644|-) [0-9a-f]{64} extra\.txt/); // mode is '-' on Windows (not compared there)
  });
  pair(({ expected, actual }) => {
    put(actual, 'skills/a/SKILL.md', 'changed\n');
    assert.equal(compareTrees(expected, actual).status, 'different');
  });
  pair(({ expected, actual }) => {
    put(expected, 'only-in-zip.txt', 'x');
    const r = compareTrees(expected, actual);
    assert.equal(r.status, 'different');
    assert.match(r.diff, /-f (644|-) [0-9a-f]{64} only-in-zip\.txt/); // mode is '-' on Windows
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

test('a missing directory is reported as an error, not as same or different', () => {
  pair(({ dir, expected }) => {
    const r = compareTrees(expected, join(dir, 'nope'));
    assert.equal(r.status, 'error');
    assert.match(r.diff, /not found/);
  });
});

test('manifest exit 2 (input error, e.g. a file instead of a directory) is an error', () => {
  pair(({ expected, actual }) => {
    const r = compareTrees(expected, join(actual, 'run.sh'));
    assert.equal(r.status, 'error');
    assert.match(r.diff, /exit 2/);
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
  const internalOnly = buildCatalog({ repoUrl: 'file:///x', sha, plugins: [{ name: 'one', version: '1.0.0', dependencies: [{ name: 'd', marketplace: 'devran' }] }] });
  assert.ok(!('allowCrossMarketplaceDependenciesOn' in internalOnly), 'devran-internal dependencies need no cross-marketplace allowance');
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

const LIST_TEXT = [
  'Installed plugins:', '',
  '  \u276f good@devran', '    Version: 1.0.0', '    Scope: user', '    Status: \u2714 enabled', '',
  '  \u276f needs-dep@devran', '    Version: 1.0.4', '    Scope: user', '    Status: \u2718 failed to load',
  '    Error: Dependency "infinity-authoring@Pega" is not installed \u2014 run `claude plugin install infinity-authoring@Pega`', '',
  '  \u276f broken@devran', '    Version: 1.0.0', '    Status: \u2718 failed to load', '    Error: manifest is invalid',
].join('\n');

test('plugin list parsing', () => {
  const list = parsePluginList(LIST_TEXT);
  assert.deepEqual(list.map((e) => e.id), ['good@devran', 'needs-dep@devran', 'broken@devran']);
  assert.equal(list[0].status, '\u2714 enabled');
  assert.match(list[1].error, /infinity-authoring@Pega/);
});

// Manifests: one with an external (Pega) dependency, one with a devran-internal dependency, one without.
const EXTERNAL = { name: 'needs-dep', dependencies: [{ name: 'infinity-authoring', marketplace: 'Pega' }] };
const INTERNAL = { name: 'needs-x', dependencies: [{ name: 'x', marketplace: 'devran' }] };
const PLAIN = { name: 'plain' };
const OK_INSTALL = { status: 0, out: '' };
const entry = (status, error = null) => ({ id: 'p@devran', version: '1.0.0', status, error });

test('classifyLoad: an enabled status that still carries an error is FAIL, not loaded', () => {
  const e = classifyLoad(entry('\u2714 enabled', 'hooks/hooks.json is invalid'), PLAIN);
  assert.equal(e.outcome, 'fail');
  assert.match(e.reason, /enabled but reports an error: .*hooks\/hooks\.json is invalid/);
  assert.equal(classifyLoad(entry('\u2714 enabled', ''), PLAIN).outcome, 'fail'); // an empty "Error:" line is still an error line
  assert.equal(classifyLoad(entry('\u2714 enabled', null), PLAIN).outcome, 'loaded');
  assert.equal(decidePlugin({ manifest: PLAIN, install: { status: 0, out: '' }, listEntry: entry('\u2714 enabled', 'boom') }).status, 'FAIL');
});

test('classifyLoad: an enabled plugin is loaded', () => {
  assert.equal(classifyLoad(entry('\u2714 enabled'), PLAIN).outcome, 'loaded');
});

test('classifyLoad: only a declared external dependency reported missing is UNCHECKED', () => {
  const e = entry('\u2718 failed to load', 'Dependency "infinity-authoring@Pega" is not installed \u2014 run `claude plugin install infinity-authoring@Pega`');
  assert.equal(classifyLoad(e, EXTERNAL).outcome, 'unchecked-dependency');
});

test('classifyLoad: a generic error mentioning dependencies is a failure, not UNCHECKED', () => {
  for (const error of ['Failed to resolve dependencies: network unreachable', 'dependency cycle detected', 'invalid dependencies field']) {
    assert.equal(classifyLoad(entry('\u2718 failed to load', error), EXTERNAL).outcome, 'fail', error);
  }
});

test('classifyLoad: the Pega dependency named by a plugin that does not declare it is a failure', () => {
  const e = entry('\u2718 failed to load', 'Dependency "infinity-authoring@Pega" is not installed');
  assert.equal(classifyLoad(e, PLAIN).outcome, 'fail');
});

test('classifyLoad: a missing devran-internal dependency is a failure', () => {
  const e = entry('\u2718 failed to load', 'Dependency "x@devran" is not installed');
  const r = classifyLoad(e, INTERNAL);
  assert.equal(r.outcome, 'fail');
  assert.match(r.reason, /internal dependency/);
  // A dependency declared without a marketplace is internal too.
  assert.equal(classifyLoad(entry('\u2718 failed to load', 'Dependency "y" is not installed'), { dependencies: [{ name: 'y' }] }).outcome, 'fail');
  // Also internal when the plugin ALSO declares the external one.
  const both = { dependencies: [{ name: 'x', marketplace: 'devran' }, { name: 'infinity-authoring', marketplace: 'Pega' }] };
  assert.equal(classifyLoad(entry('\u2718 failed to load', 'Dependency "x@devran" is not installed'), both).outcome, 'fail');
});

test('classifyLoad: missing entry or unexpected status is a failure', () => {
  assert.equal(classifyLoad(undefined, PLAIN).outcome, 'fail');
  assert.equal(classifyLoad(entry('disabled'), PLAIN).outcome, 'fail');
});

test('namesMissingDependency matches exact name@marketplace only', () => {
  assert.equal(namesMissingDependency('Dependency "a@B" is not installed', 'a', 'B'), true);
  assert.equal(namesMissingDependency('Dependency "a@Bx" is not installed', 'a', 'B'), false);
  assert.equal(namesMissingDependency('Dependency "xa@B" is not installed', 'a', 'B'), false);
});

test('decidePlugin: install failure is FAIL even when the output names the external dependency', () => {
  const install = { status: 1, out: 'Dependency "infinity-authoring@Pega" is not installed' };
  const d = decidePlugin({ manifest: EXTERNAL, install, listEntry: undefined });
  assert.equal(d.status, 'FAIL');
  assert.equal(d.loadUnchecked, false);
  assert.equal(exitCodeFor([d]), 1);
  const generic = decidePlugin({ manifest: EXTERNAL, install: { status: 1, out: 'could not resolve dependencies' }, listEntry: undefined });
  assert.equal(generic.status, 'FAIL');
  assert.equal(exitCodeFor([generic]), 1);
});

test('decidePlugin: external Pega dependency at load is PASS with load UNCHECKED and exit 0', () => {
  const listEntry = entry('\u2718 failed to load', 'Dependency "infinity-authoring@Pega" is not installed');
  const d = decidePlugin({ manifest: EXTERNAL, install: OK_INSTALL, listEntry });
  assert.equal(d.status, 'PASS');
  assert.equal(d.loadUnchecked, true);
  assert.equal(exitCodeFor([d]), 0);
});

test('decidePlugin: generic dependencies error at load is FAIL; missing devran-internal dependency is FAIL', () => {
  const generic = decidePlugin({ manifest: EXTERNAL, install: OK_INSTALL, listEntry: entry('\u2718 failed to load', 'bad dependencies block') });
  assert.equal(generic.status, 'FAIL');
  const internal = decidePlugin({ manifest: INTERNAL, install: OK_INSTALL, listEntry: entry('\u2718 failed to load', 'Dependency "x@devran" is not installed') });
  assert.equal(internal.status, 'FAIL');
  assert.equal(exitCodeFor([generic, internal]), 1);
});

test('decidePlugin: a compare error or difference is FAIL, and wins over a clean load', () => {
  const err = compareProblem('plugin ZIP vs installed tree', { status: 'error', diff: 'exit 2: not a directory or missing' });
  assert.match(err, /could not be compared/);
  const diff = compareProblem('plugin ZIP vs installed tree', { status: 'different', diff: '--- a\n+++ b' });
  assert.match(diff, /differs/);
  assert.equal(compareProblem('x', { status: 'same', diff: '' }), null);
  for (const problem of [err, diff]) {
    const d = decidePlugin({ manifest: PLAIN, install: OK_INSTALL, problems: [problem], listEntry: entry('\u2714 enabled') });
    assert.equal(d.status, 'FAIL');
    assert.equal(exitCodeFor([d]), 1);
  }
  const ok = decidePlugin({ manifest: PLAIN, install: OK_INSTALL, listEntry: entry('\u2714 enabled') });
  assert.equal(ok.status, 'PASS');
  assert.equal(exitCodeFor([ok]), 0);
});

test('exitCodeFor: one FAIL among passes is non-zero; an empty list (nothing checked) is also non-zero', () => {
  assert.equal(exitCodeFor([{ status: 'PASS' }, { status: 'FAIL' }]), 1);
  assert.equal(exitCodeFor([{ status: 'PASS', loadUnchecked: true }]), 0);
  assert.equal(exitCodeFor([]), 1);
});

test('realConfigHashes covers plugin state files and settings.json; missing is recorded and compared consistently', () => {
  const dir = tempDir();
  try {
    const keys = ['plugins/installed_plugins.json', 'plugins/known_marketplaces.json', 'settings.json'];
    const missing = Object.fromEntries(keys.map((k) => [k, 'missing']));
    assert.deepEqual(realConfigHashes({}, dir), missing);
    put(dir, '.claude/plugins/installed_plugins.json', '{}\n');
    const a = realConfigHashes({}, dir);
    assert.match(a['plugins/installed_plugins.json'], /^[0-9a-f]{64}$/);
    assert.equal(a['settings.json'], 'missing');
    assert.deepEqual(realConfigHashes({}, dir), a);
    put(dir, '.claude/settings.json', '{"a":1}\n');
    assert.notDeepEqual(realConfigHashes({}, dir), a);
  } finally { cleanup(dir); }
});

test('realConfigHashes hashes $CLAUDE_CONFIG_DIR of the caller when set, else ~/.claude', () => {
  const home = tempDir(), cfg = tempDir();
  try {
    put(home, '.claude/settings.json', 'home\n');
    put(cfg, 'settings.json', 'cfg\n');
    const viaHome = realConfigHashes({}, home);
    const viaCfg = realConfigHashes({ CLAUDE_CONFIG_DIR: cfg }, home);
    assert.notEqual(viaHome['settings.json'], 'missing');
    assert.notEqual(viaCfg['settings.json'], viaHome['settings.json']);
    put(cfg, 'plugins/known_marketplaces.json', '{}\n');
    assert.notEqual(realConfigHashes({ CLAUDE_CONFIG_DIR: cfg }, home)['plugins/known_marketplaces.json'], 'missing');
    assert.equal(realConfigHashes({}, home)['plugins/known_marketplaces.json'], 'missing');
  } finally { cleanup(home); cleanup(cfg); }
});

const DEP = '\u2718 failed to load';
const DEP_ERR = 'Dependency "infinity-authoring@Pega" is not installed';

test('classifyLoad: UNCHECKED only when every error is the declared external dependency message', () => {
  // Real hint text after the message is part of it.
  assert.equal(classifyLoad(entry(DEP, `${DEP_ERR} \u2014 run \`claude plugin install infinity-authoring@Pega\``), EXTERNAL).outcome, 'unchecked-dependency');
  // The exact text observed with Claude Code 2.1.326, including the marketplace hint.
  assert.equal(classifyLoad(entry(DEP, `${DEP_ERR} \u2014 run \`claude plugin install infinity-authoring@Pega\`, or check that its marketplace is added`), EXTERNAL).outcome, 'unchecked-dependency');
  // The same message twice is still fully accounted for.
  assert.equal(classifyLoad(entry(DEP, `${DEP_ERR}\n${DEP_ERR}`), EXTERNAL).outcome, 'unchecked-dependency');
  // Any additional error makes it a failure, in either order, on a new line or the same line.
  for (const error of [`${DEP_ERR}\nhooks/hooks.json is invalid`, `manifest is invalid\n${DEP_ERR}`, `${DEP_ERR}; skill frontmatter broken`]) {
    const r = classifyLoad(entry(DEP, error), EXTERNAL);
    assert.equal(r.outcome, 'fail', error);
  }
  // No error text at all is not accounted for.
  assert.equal(classifyLoad(entry(DEP, null), EXTERNAL).outcome, 'fail');
  const d = decidePlugin({ manifest: EXTERNAL, install: OK_INSTALL, listEntry: entry(DEP, `${DEP_ERR}\nanother problem`) });
  assert.equal(d.status, 'FAIL');
});

test('parsePluginList keeps the full multi-line error text', () => {
  const text = [
    '  \u276f multi@devran', '    Version: 1.0.0', '    Status: \u2718 failed to load', '    Error: first problem',
    '      second problem line', '      third line', '', '  \u276f next@devran', '    Version: 1.0.0', '    Status: \u2714 enabled',
  ].join('\n');
  const list = parsePluginList(text);
  assert.equal(list[0].error, 'first problem\nsecond problem line\nthird line');
  assert.equal(list[1].id, 'next@devran');
  assert.equal(list[1].error, null);
  assert.equal(list[1].status, '\u2714 enabled');
});

test('skillZipFor builds the exact name from the installed skill version', () => {
  assert.equal(skillZipFor('model-testing', '2.1.2'), 'model-testing-v2.1.2-lts.zip');
  assert.notEqual(skillZipFor('model-testing', '2.1.2'), 'model-testing-v2.1.20-lts.zip');
});

// CLI-level tests with a stub claude binary; they stop before anything is installed.
const PARITY = join(fileURLToPath(new URL('../../scripts', import.meta.url)), 'check-install-parity.mjs');
function cli(stubBody, extra = []) {
  const dir = tempDir();
  try {
    const stub = join(dir, 'claude-stub.sh');
    writeFileSync(stub, `#!/bin/sh\n${stubBody}\n`);
    chmodSync(stub, 0o755);
    const r = spawnSync(process.execPath, [PARITY, '--tmp', dir, '--dist', dir, '--repo', dir, '--sha', 'a'.repeat(40), ...extra], {
      encoding: 'utf8', timeout: 60_000, env: { ...process.env, CLAUDE_BIN: stub },
    });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  } finally { cleanup(dir); }
}

test('check-install-parity: a non-zero `claude --version` is FAIL with exit 2', { skip: process.platform === 'win32' }, () => {
  const r = cli('echo "boom" >&2\nexit 3');
  assert.equal(r.code, 2);
  assert.match(r.out, /FAIL .*--version exited 3/);
});

test('check-install-parity: no plugins discovered is FAIL with non-zero exit, never PASS', { skip: process.platform === 'win32' }, () => {
  const dir = tempDir();
  try {
    const repo = join(dir, 'repo');
    put(repo, 'plugins/.gitkeep', '');
    git(repo, ['init', '-q'], { timeout: 30_000 });
    const sha = commitAll(repo, 'x');
    const stub = join(dir, 'claude-stub.sh');
    writeFileSync(stub, '#!/bin/sh\necho 9.9.9\nexit 0\n');
    chmodSync(stub, 0o755);
    const r = spawnSync(process.execPath, [PARITY, '--tmp', dir, '--dist', dir, '--repo', repo, '--sha', sha], {
      encoding: 'utf8', timeout: 60_000, env: { ...process.env, CLAUDE_BIN: stub },
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL parity run aborted: no plugins discovered/);
    assert.doesNotMatch(r.stdout, /^PASS (?!real user config)/m);
  } finally { cleanup(dir); }
});

test('parsePluginList: a second Error: line is appended, so classifyLoad cannot be hidden by it', () => {
  const text = ['  \u276f p@devran', '    Status: ' + DEP, '    Error: hooks/hooks.json is invalid', `    Error: ${DEP_ERR}`].join('\n');
  const e = parsePluginList(text)[0];
  assert.equal(e.error, `hooks/hooks.json is invalid\n${DEP_ERR}`);
  assert.equal(classifyLoad(e, EXTERNAL).outcome, 'fail');
});

test('parsePluginList: unindented continuation lines after Error: are kept (and make UNCHECKED a failure)', () => {
  const text = ['  \u276f p@devran', '    Status: ' + DEP, `    Error: ${DEP_ERR}`, 'unindented extra problem', '', '  \u276f q@devran', '    Status: \u2714 enabled'].join('\n');
  const list = parsePluginList(text);
  assert.equal(list[0].error, `${DEP_ERR}\nunindented extra problem`);
  assert.equal(classifyLoad(list[0], EXTERNAL).outcome, 'fail');
  assert.equal(list[1].error, null);
  assert.equal(list[1].status, '\u2714 enabled');
});

test('classifyLoad: the accepted hint is pinned to the declared dependency id', () => {
  const ok = `${DEP_ERR} \u2014 run \`claude plugin install infinity-authoring@Pega\``;
  assert.equal(classifyLoad(entry(DEP, ok), EXTERNAL).outcome, 'unchecked-dependency');
  for (const hint of ['run `rm -rf something`', 'run `claude plugin install other@Pega`', 'run `claude plugin install infinity-authoring@Pega && evil`']) {
    assert.equal(classifyLoad(entry(DEP, `${DEP_ERR} \u2014 ${hint}`), EXTERNAL).outcome, 'fail', hint);
  }
});

test('skillZipDecision: a missing exact skill ZIP and a SKILL.md without metadata.version are FAIL', () => {
  const md = '---\nname: model-testing\ndescription: d\nmetadata:\n  version: "2.1.2"\n---\n';
  assert.deepEqual(skillZipDecision('model-testing', md, ['model-testing-v2.1.2-lts.zip']), { zip: 'model-testing-v2.1.2-lts.zip', problem: null });
  const wrongVersion = skillZipDecision('model-testing', md, ['model-testing-v2.1.1-lts.zip', 'model-testing-v2.1.20-lts.zip']);
  assert.match(wrongVersion.problem, /missing skill ZIP model-testing-v2.1.2-lts.zip/);
  assert.match(skillZipDecision('model-testing', '---\nname: model-testing\n---\n', ['model-testing-v2.1.2-lts.zip']).problem, /no metadata.version/);
  assert.match(skillZipDecision('model-testing', null, []).problem, /no metadata.version/);
});
