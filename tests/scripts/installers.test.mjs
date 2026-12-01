import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildFromTree } from '../../scripts/lib/build.mjs';
import { commitAll, git, run } from '../../scripts/lib/common.mjs';
import { readZip, writeZip } from '../../scripts/lib/zip.mjs';
import { COMBINED_PACKAGE, buildPackages, installZipName, packageEntries, prepareInstallerOutDir, toEol, writeInstallerOutput } from '../../scripts/lib/installers.mjs';
import { FIXED_DATE, cleanup, put, tempDir } from './fixtures.mjs';
import { NAMES, PLUGINS, makeInstallerTree, putInstallerSources } from './installer-fixtures.mjs';
import { assertStandalone, standaloneChangelog, standaloneScripts, standaloneText } from '../../scripts/lib/standalone.mjs';

const SCRIPT = fileURLToPath(new URL('../../scripts/build-installers.mjs', import.meta.url));
const cli = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 120_000 });
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

/** Builds a tree and its dist; passes { dir, tree, dist, readDist } to fn. */
function withTree(fn) {
  const dir = tempDir('devran-inst-');
  try {
    const tree = makeInstallerTree(join(dir, 'tree'));
    const dist = join(dir, 'dist');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    return fn({ dir, tree, dist, readDist: (n) => readFileSync(join(dist, n)) });
  } finally { cleanup(dir); }
}

const text = (built, pkg, rel) => built.packages[pkg].get(rel).data.toString('utf8');

test('builds one package per plugin, the combined package and the skills folder, with the expected files', () => {
  withTree(({ tree, readDist }) => {
    const built = buildPackages(tree, readDist);
    assert.deepEqual(Object.keys(built.packages).sort(), [...NAMES.map((n) => `${n}-install`), 'devran-install', 'skills'].sort());
    const launchers = ['install.sh', 'install-mac.command', 'install.ps1', 'install-windows.cmd'];
    assert.deepEqual([...built.packages['casework-install'].keys()].sort(), [
      'README.txt', 'SHA256SUMS.txt', 'casework-1.0.8.zip', 'guides/CHANGELOG.md', 'guides/casework-user-guide.md', ...launchers,
    ].sort());
    assert.deepEqual([...built.packages[COMBINED_PACKAGE].keys()].sort(), [
      'README.txt', 'SHA256SUMS.txt', ...PLUGINS.map(([n, v]) => `${n}-${v}.zip`), 'guides/CHANGELOG.md', 'guides/devran-user-guide.md',
      ...NAMES.map((n) => `guides/${n}-user-guide.md`), ...launchers,
    ].sort());
    // Skills: the upload-capable skills only (aidd-orchestrator has no skill ZIP).
    assert.deepEqual([...built.packages.skills.keys()].sort(), [
      'SHA256SUMS.txt', 'author-voice-v2.0.3-lts.zip', 'casework-v4.1.6-lts.zip', 'model-testing-v2.1.4-lts.zip', 'wiki-pages-v1.2.3-lts.zip',
      'guides/author-voice-user-guide.md', 'guides/casework-user-guide.md', 'guides/model-testing-user-guide.md', 'guides/wiki-pages-user-guide.md', 'guides/devran-user-guide.md',
    ].sort());
    assert.equal(built.startHere.data.toString('utf8'), 'START HERE\n');
  });
});

test('the plugin ZIP inside a package is the ZIP from dist, byte for byte; SHA256SUMS.txt lists exactly the ZIPs', () => {
  withTree(({ tree, readDist }) => {
    const built = buildPackages(tree, readDist);
    const one = built.packages['casework-install'];
    assert.ok(one.get('casework-1.0.8.zip').data.equals(readDist('casework-1.0.8.zip')));
    assert.equal(text(built, 'casework-install', 'SHA256SUMS.txt'), `${sha(readDist('casework-1.0.8.zip'))}  casework-1.0.8.zip\n`);
    const combined = text(built, COMBINED_PACKAGE, 'SHA256SUMS.txt').trimEnd().split('\n');
    assert.deepEqual(combined.map((l) => l.split('  ')[1]), PLUGINS.map(([n, v]) => `${n}-${v}.zip`), 'sorted by file name');
    for (const l of combined) assert.equal(l.split('  ')[0], sha(readDist(l.split('  ')[1])));
    assert.match(text(built, 'skills', 'SHA256SUMS.txt'), /^[0-9a-f]{64} {2}author-voice-v2\.0\.3-lts\.zip\n/);
  });
});

test('templates: each package gets its own flavour; tokens come from plugin.json, SKILL.md and packages.json', () => {
  withTree(({ tree, readDist }) => {
    const built = buildPackages(tree, readDist);
    const one = text(built, 'casework-install', 'guides/casework-user-guide.md');
    assert.match(one, /^# casework: User Guide \(4\.1\.6 LTS, plugin 1\.0\.8\)/);
    assert.match(one, /Start with `\/casework:casework`\./);
    assert.match(one, /Installed with casework-install\./);
    assert.doesNotMatch(one, /devran-install\./);
    const combined = text(built, COMBINED_PACKAGE, 'guides/casework-user-guide.md');
    assert.match(combined, /Installed with devran-install\./);
    const skill = text(built, 'skills', 'guides/casework-user-guide.md');
    assert.match(skill, /^# casework: User Guide \(4\.1\.6 LTS\)\n/, 'the skill guide has no plugin version in its heading');
    assert.match(skill, /Start with `\/casework`\./, 'a skill copy has no plugin prefix');
    assert.match(skill, /Upload `casework-v4\.1\.6-lts\.zip`\./);
    assert.match(text(built, COMBINED_PACKAGE, 'guides/devran-user-guide.md'), /Combined: casework 1\.0\.8\./);
    assert.match(text(built, 'skills', 'guides/devran-user-guide.md'), /Skills: casework-v4\.1\.6-lts\.zip and 1\.2\.3\./);

    const readme = text(built, 'casework-install', 'README.txt');
    assert.match(readme, /^START casework 1\.0\.8 \/casework:casework\nSummary of casework\nClaude Code 2\.1\.215 or later\.\n   - Pega plugin needed\.\n   - Second line\.\n/);
    assert.match(readme, /Earlier: pega-companion/);
    assert.match(readme, /Skill ZIP casework-v4\.1\.6-lts\.zip/);
    const aidd = text(built, 'aidd-orchestrator-install', 'README.txt');
    assert.match(aidd, /Claude Code 2\.1\.292 or later\./);
    assert.match(aidd, /No skill ZIP\./);
    assert.doesNotMatch(aidd, /Earlier:|Pega plugin/);
    assert.match(readme, /Plugins: aidd-orchestrator, author-voice, casework, model-testing, wiki-pages/);
    const table = text(built, COMBINED_PACKAGE, 'README.txt').split('\n').filter((l) => l.startsWith('   '));
    assert.equal(table.length, 5);
    assert.match(table[0], /^ {3}aidd-orchestrator 1\.0\.1 {3}\/aidd-orchestrator:aidd-orchestrator {3}Summary of aidd-orchestrator$/);
  });
});

test('CHANGELOG.md: a copy of the plugin changelog; the combined one holds all of them in plugin order', () => {
  withTree(({ tree, readDist }) => {
    const built = buildPackages(tree, readDist);
    assert.equal(text(built, 'wiki-pages-install', 'guides/CHANGELOG.md'), readFileSync(join(tree, 'plugins/wiki-pages/CHANGELOG.md'), 'utf8'));
    const all = text(built, COMBINED_PACKAGE, 'guides/CHANGELOG.md');
    let at = -1;
    for (const n of NAMES) {
      const i = all.indexOf(`# Changelog: ${n}\n`);
      assert.ok(i > at, `${n} comes after the previous plugin`);
      at = i;
    }
  });
});

test('line endings: everything is LF whatever the source had, except install-windows.cmd, which is CRLF', () => {
  withTree(({ tree, readDist }) => {
    // Put CRLF into the sources that ship as text, and an LF-only launcher.
    for (const rel of ['installers/install.sh', 'installers/install.ps1', 'installers/readme/plugin.txt', 'installers/guides/casework-user-guide.md', 'plugins/casework/CHANGELOG.md']) {
      const p = join(tree, rel);
      writeFileSync(p, readFileSync(p, 'utf8').replace(/\n/g, '\r\n'));
    }
    const built = buildPackages(tree, readDist);
    for (const [pkg, files] of Object.entries(built.packages)) {
      for (const [rel, f] of files) {
        if (rel.endsWith('.zip')) continue;
        const s = f.data.toString('latin1');
        if (rel === 'install-windows.cmd') {
          assert.ok(s.includes('\r\n'), `${pkg}/${rel} has CRLF`);
          assert.ok(!/(^|[^\r])\n/.test(s) && !/\r(?!\n)/.test(s), `${pkg}/${rel}: CRLF on every line`);
        } else assert.ok(!s.includes('\r'), `${pkg}/${rel} has no CR`);
      }
    }
  });
});

test('toEol: any mix becomes uniform LF or CRLF', () => {
  assert.equal(toEol('a\r\nb\nc\r\n', 'lf'), 'a\nb\nc\n');
  assert.equal(toEol('a\r\nb\nc\r\n', 'crlf'), 'a\r\nb\r\nc\r\n');
});

test('ZIP entries: root folder, explicit directories, exec bit on .sh and .command only', () => {
  withTree(({ tree, readDist }) => {
    const built = buildPackages(tree, readDist);
    const entries = readZip(zipOf(built, 'casework-install'));
    const byName = Object.fromEntries(entries.map((e) => [e.name, e]));
    assert.ok(byName['casework-install/'].isDir);
    assert.ok(byName['casework-install/guides/'].isDir);
    assert.ok(entries.every((e) => e.name.startsWith('casework-install/')));
    for (const [n, mode] of [['install.sh', 0o755], ['install-mac.command', 0o755], ['install.ps1', 0o644], ['install-windows.cmd', 0o644], ['README.txt', 0o644], ['casework-1.0.8.zip', 0o644], ['guides/CHANGELOG.md', 0o644]]) {
      assert.equal(byName[`casework-install/${n}`].mode, mode, `mode of ${n}`);
    }
  });
});

const zipOf = (built, name) => writeZip(packageEntries(name, built.packages[name]), { mtime: FIXED_DATE });

test('same sources and ZIPs give identical output; a changed source changes only what it feeds', () => {
  withTree(({ dir, tree, readDist }) => {
    const a = join(dir, 'a'); const b = join(dir, 'b'); const c = join(dir, 'c');
    writeInstallerOutput(a, buildPackages(tree, readDist), { mtime: FIXED_DATE });
    writeInstallerOutput(b, buildPackages(tree, readDist), { mtime: FIXED_DATE });
    const files = (d) => readdirSync(d, { recursive: true }).sort();
    assert.deepEqual(files(a), files(b));
    for (const n of readdirSync(a).filter((x) => x.endsWith('.zip'))) assert.ok(readFileSync(join(a, n)).equals(readFileSync(join(b, n))), `${n} is identical`);
    assert.equal(readFileSync(join(a, 'SHA256SUMS.txt'), 'utf8'), readFileSync(join(b, 'SHA256SUMS.txt'), 'utf8'));
    put(tree, 'installers/readme/start-here.txt', 'CHANGED\n');
    writeInstallerOutput(c, buildPackages(tree, readDist), { mtime: FIXED_DATE });
    assert.equal(readFileSync(join(c, 'README.txt'), 'utf8'), 'CHANGED\n');
    assert.ok(readFileSync(join(a, 'casework-install.zip')).equals(readFileSync(join(c, 'casework-install.zip'))), 'the top README is not inside the package ZIPs');
  });
});

test('writeInstallerOutput: folders and ZIPs, install ZIP checksums sorted, exec bit on disk (POSIX)', () => {
  withTree(({ dir, tree, readDist }) => {
    const out = join(dir, 'out');
    const results = writeInstallerOutput(out, buildPackages(tree, readDist), { mtime: FIXED_DATE });
    assert.deepEqual(results.map((r) => r.file), [...NAMES.map(installZipName), 'devran-install.zip'].sort());
    const sums = readFileSync(join(out, 'SHA256SUMS.txt'), 'utf8').trimEnd().split('\n');
    assert.deepEqual(sums.map((l) => l.split('  ')[1]), results.map((r) => r.file));
    for (const l of sums) assert.equal(l.split('  ')[0], sha(readFileSync(join(out, l.split('  ')[1]))));
    assert.ok(existsSync(join(out, 'skills', 'guides', 'devran-user-guide.md')));
    assert.ok(!existsSync(join(out, 'skills.zip')), 'skills is a folder only');
    if (process.platform !== 'win32') {
      assert.equal((spawnSync('test', ['-x', join(out, 'casework-install', 'install.sh')]).status), 0);
    }
  });
});

test('prepareInstallerOutDir: replaces earlier output, refuses a folder that holds anything else', () => {
  withTree(({ dir, tree, readDist }) => {
    const out = join(dir, 'out');
    writeInstallerOutput(out, buildPackages(tree, readDist), { mtime: FIXED_DATE });
    prepareInstallerOutDir(out); // earlier output is cleared
    assert.deepEqual(readdirSync(out), []);
    put(out, 'notes.txt', 'mine\n');
    assert.throws(() => prepareInstallerOutDir(out), /not installer build output: notes\.txt/);
    assert.equal(readFileSync(join(out, 'notes.txt'), 'utf8'), 'mine\n', 'the foreign file is untouched');
    put(dir, 'afile', 'x');
    assert.throws(() => prepareInstallerOutDir(join(dir, 'afile')), /not a directory/);
  });
});

test('unusable sources are reported together: missing files, unlisted plugin, wrong plugin list, non-ASCII Windows file', () => {
  withTree(({ tree, readDist }) => {
    const data = JSON.parse(readFileSync(join(tree, 'installers/packages.json'), 'utf8'));
    delete data.casework;
    data.ghost = { summary: 'x', earlier: null, claude_min: '2.1.215', requirements: [] };
    data['wiki-pages'].claude_min = 'latest';
    put(tree, 'installers/packages.json', JSON.stringify(data));
    put(tree, 'installers/install.sh', '#!/bin/bash\nALL="casework wiki-pages"\n', 0o755);
    put(tree, 'installers/install.ps1', "$all = @('casework', 'model-testing', 'wiki-pages', 'author-voice', 'aidd-orchestrator')\n# café\n");
    cleanup(join(tree, 'installers/guides/model-testing-user-guide.md'));
    cleanup(join(tree, 'installers/readme/plugin.txt'));
    assert.throws(() => buildPackages(tree, readDist), (e) => {
      for (const part of [
        'installers/packages.json: no entry for casework', 'installers/packages.json: ghost is not a plugin', 'wiki-pages.claude_min is not x.y.z',
        'install.sh: ALL="..." is [casework wiki-pages]', 'install.ps1: contains a non-ASCII character',
        'installers/guides/model-testing-user-guide.md: missing', 'installers/readme/plugin.txt: missing',
      ]) assert.ok(e.message.includes(part), `message names: ${part}\n${e.message}`);
      return true;
    });
  });
});

test('a plugin list that differs from the plugins in install.ps1 alone is caught', () => {
  withTree(({ tree, readDist }) => {
    put(tree, 'installers/install.ps1', "$all = @('casework')\n");
    assert.throws(() => buildPackages(tree, readDist), /install\.ps1: \$all is \[casework\]/);
  });
});

test('a template with an unknown token or a plugin with two skills stops the build with a clear message', () => {
  withTree(({ tree, readDist }) => {
    put(tree, 'installers/guides/casework-user-guide.md', '# x {{nope}}\n');
    assert.throws(() => buildPackages(tree, readDist), /casework-user-guide\.md:1: unknown token \{\{nope\}\}/);
  });
  withTree(({ tree, readDist }) => {
    put(tree, 'plugins/casework/skills/second/SKILL.md', '---\nname: second\n---\n');
    assert.throws(() => buildPackages(tree, readDist), /plugins\/casework: expected exactly one skill folder, found 2/);
  });
});

test('a plugin ZIP missing from dist stops the build', () => {
  withTree(({ tree }) => {
    assert.throws(() => buildPackages(tree, () => { throw new Error('casework-1.0.8.zip is not in dist'); }), /casework-1\.0\.8\.zip is not in dist/);
  });
});

/** A git repository holding the synthetic tree, for the CLI tests. */
function withRepo(fn) {
  const dir = tempDir('devran-inst-cli-');
  try {
    makeInstallerTree(dir);
    git(dir, ['init', '-q'], { timeout: 30_000 });
    commitAll(dir, 'fixture');
    return fn(dir);
  } finally { cleanup(dir); }
}

test('CLI: builds from a commit with and without --dist, with the same bytes; exit 1 and 2 for errors', () => {
  withRepo((repo) => {
    const dist = join(repo, '.out-dist');
    const out1 = join(repo, '.out-1');
    const out2 = join(repo, '.out-2');
    const dr = spawnSync(process.execPath, [fileURLToPath(new URL('../../scripts/build-dist.mjs', import.meta.url)), '--repo', repo, '--out', dist], { encoding: 'utf8', timeout: 120_000 });
    assert.equal(dr.status, 0, dr.stderr);
    let r = cli('--repo', repo, '--dist', dist, '--out', out1);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /wrote 6 install ZIPs/);
    r = cli('--repo', repo, '--out', out2);
    assert.equal(r.status, 0, r.stderr);
    for (const n of readdirSync(out1).filter((x) => x.endsWith('.zip'))) assert.ok(readFileSync(join(out1, n)).equals(readFileSync(join(out2, n))), `${n}: --dist and no --dist agree`);
    assert.equal(cli('--repo', repo, '--bogus').status, 2);
    assert.equal(cli('--repo', repo, '--out').status, 2);
    r = cli('--repo', repo, '--commit', 'no-such-rev', '--out', join(repo, '.out-3'));
    assert.equal(r.status, 1);
    r = cli('--repo', repo, '--dist', join(repo, 'nothing-here'), '--out', join(repo, '.out-4'));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /is not in .*nothing-here: run scripts\/build-dist\.mjs/);
  });
});

test('CLI: a commit without installers/ fails with exit 1', () => {
  const dir = tempDir('devran-inst-cli-');
  try {
    makeInstallerTree(dir);
    cleanup(join(dir, 'installers'));
    git(dir, ['init', '-q'], { timeout: 30_000 });
    commitAll(dir, 'fixture');
    const r = cli('--repo', dir, '--out', join(dir, '.out'));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /installers/);
  } finally { cleanup(dir); }
});

test('putInstallerSources can describe another plugin set, so the list check is a real comparison', () => {
  withTree(({ tree, readDist }) => {
    putInstallerSources(tree, ['casework']);
    assert.throws(() => buildPackages(tree, readDist), /install\.sh: ALL="\.\.\." is \[casework\]/);
  });
});

test('run: a string given as input reaches the child on stdin (the launcher scenario sends Enter that way)', () => {
  const r = run(process.execPath, ['-e', "process.stdin.on('data', (d) => process.stdout.write(String(d).toUpperCase()))"], { input: 'enter\n' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'ENTER\n');
});

// ---- standalone builds (--only) ----
const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const stubZip = () => Buffer.from('zip');

test('standalone: every plugin alone, and a pair, build from the real installer sources and name nothing else', () => {
  const all = ['aidd-orchestrator', 'author-voice', 'casework', 'model-testing', 'production-readiness', 'test-port', 'wiki-pages'];
  for (const only of [...all.map((n) => [n]), ['model-testing', 'test-port']]) {
    const built = buildPackages(REPO_ROOT, stubZip, { only });
    assert.deepEqual(Object.keys(built.packages).sort(), only.map((n) => `${n}-install`).sort());
    assert.equal(built.startHere, null);
    for (const n of only) {
      const files = built.packages[`${n}-install`];
      const sh = files.get('install.sh').data.toString('utf8');
      const ps = files.get('install.ps1').data.toString('utf8');
      assert.match(sh, new RegExp(`^ALL="${only.join(' ')}"$`, 'm'), `${n}: ALL in install.sh`);
      assert.ok(ps.includes(`$all = @(${only.map((x) => `'${x}'`).join(', ')})`), `${n}: $all in install.ps1`);
      assert.ok(!/\},\n\)/.test(ps), `${n}: a comma is left behind the last earlier-plugin entry`);
      assert.ok(!/\ball (seven|six)\b/i.test(files.get('README.txt').data.toString('utf8')));
      assertStandalone(files, only, all);
    }
  }
});

test('standalone: the installer script of a single package is valid shell, and the full build is unchanged by the option', { skip: process.platform === 'win32' }, () => {
  const built = buildPackages(REPO_ROOT, stubZip, { only: ['model-testing'] });
  const dir = tempDir('devran-sa-');
  try {
    writeFileSync(join(dir, 'install.sh'), built.packages['model-testing-install'].get('install.sh').data);
    const r = spawnSync('bash', ['-n', join(dir, 'install.sh')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const full = buildPackages(REPO_ROOT, stubZip);
    assert.ok(Object.keys(full.packages).includes(COMBINED_PACKAGE), 'a full build still has the combined package');
    assert.ok(full.startHere, 'a full build still has the start-here README');
    const allLine = /^ALL="([^"]*)"$/m.exec(full.packages[COMBINED_PACKAGE].get('install.sh').data.toString('utf8'))[1].split(' ').sort();
    assert.deepEqual(allLine, ['aidd-orchestrator', 'author-voice', 'casework', 'model-testing', 'production-readiness', 'test-port', 'wiki-pages']);
  } finally { cleanup(dir); }
});

test('standalone: unknown or empty --only is an error that says so', () => {
  assert.throws(() => buildPackages(REPO_ROOT, stubZip, { only: ['no-such-plugin'] }), /unknown plugins: no-such-plugin/);
  assert.throws(() => buildPackages(REPO_ROOT, stubZip, { only: [] }), /names no plugin/);
});

test('standalone: assertStandalone stops on a leaked plugin name, devran-install or a count of the set', () => {
  const files = (t) => new Map([['README.txt', { data: Buffer.from(t) }]]);
  assert.throws(() => assertStandalone(files('see wiki-pages'), ['casework'], ['casework', 'wiki-pages']), /names wiki-pages/);
  assert.throws(() => assertStandalone(files('use devran-install'), ['casework'], ['casework', 'wiki-pages']), /devran-install/);
  assert.throws(() => assertStandalone(files('installs all seven plugins'), ['casework'], ['casework', 'wiki-pages']), /counts the whole set/);
  assertStandalone(files('only casework here'), ['casework'], ['casework', 'wiki-pages']);
  assertStandalone(new Map([['x.zip', { data: Buffer.from('wiki-pages') }]]), ['casework'], ['casework', 'wiki-pages']);
});

test('standalone: text and changelog helpers remove only what names the rest of the set', () => {
  const keep = ['model-testing'];
  const all = ['model-testing', 'casework'];
  const guide = 'Plugin `model-testing`. The combined guide `devran-user-guide.md` is in the combined package `devran-install`, not in this folder.\n- [ ] To get all seven Devran plugins instead, use the combined package `devran-install` (see its README.txt).\n- [ ] Windows: double-click.\nThis removes the `devran` marketplace and all Devran plugins together.';
  const out = standaloneText(guide, keep, all);
  assert.equal(out, 'Plugin `model-testing`.\n- [ ] Windows: double-click.\nThis removes the `devran` marketplace and all plugins installed through it together.');
  assert.equal(standaloneChangelog('a\nuses casework here\nb', keep, all), 'a\nb');
  const sc = standaloneScripts({ 'install.sh': 'ALL="model-testing casework"\n', 'install.ps1': "$all = @('model-testing', 'casework')\n", 'install-mac.command': '# bash install.sh casework wiki-pages\n', 'install-windows.cmd': 'rem install.ps1 casework wiki-pages\n' }, keep, all);
  assert.equal(sc['install.sh'], 'ALL="model-testing"\n');
  assert.equal(sc['install.ps1'], "$all = @('model-testing')\n");
  assert.equal(sc['install-mac.command'], '# bash install.sh model-testing\n');
  assert.equal(sc['install-windows.cmd'], 'rem install.ps1 model-testing\n');
});

test('CLI: --only writes one package per named plugin, with no combined package, skills folder or start-here README', () => {
  withRepo((repo) => {
    const dist = join(repo, '.out-dist');
    const out = join(repo, '.out-only');
    const dr = spawnSync(process.execPath, [fileURLToPath(new URL('../../scripts/build-dist.mjs', import.meta.url)), '--repo', repo, '--out', dist], { encoding: 'utf8', timeout: 120_000 });
    assert.equal(dr.status, 0, dr.stderr);
    let r = cli('--repo', repo, '--dist', dist, '--out', out, '--only', 'casework, wiki-pages');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /wrote 2 standalone install ZIPs/);
    assert.deepEqual(readdirSync(out).sort(), ['SHA256SUMS.txt', 'casework-install', 'casework-install.zip', 'wiki-pages-install', 'wiki-pages-install.zip']);
    r = cli('--repo', repo, '--dist', dist, '--out', join(repo, '.out-bad'), '--only', 'nope');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /unknown plugins: nope/);
  });
});
