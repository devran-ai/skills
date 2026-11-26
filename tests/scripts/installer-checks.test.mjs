import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildFromTree } from '../../scripts/lib/build.mjs';
import { buildPackages, writeInstallerOutput } from '../../scripts/lib/installers.mjs';
import { INSTALLER_RULE_IDS, expectedPackageFiles, runInstallerRules } from '../../scripts/lib/installer-checks.mjs';
import { rulePrivacyTerms } from '../../scripts/lib/checks.mjs';
import { readZip, writeZip } from '../../scripts/lib/zip.mjs';
import { FIXED_DATE, cleanup, tempDir } from './fixtures.mjs';
import { NAMES, makeInstallerTree } from './installer-fixtures.mjs';

const CHECK = fileURLToPath(new URL('../../scripts/check-packages.mjs', import.meta.url));

/** Tree, dist and install output in a temp dir; fn gets paths and ctx for the rules. */
function scenario(fn) {
  const dir = tempDir('devran-instchk-');
  try {
    const tree = makeInstallerTree(join(dir, 'tree'));
    const dist = join(dir, 'dist');
    const out = join(dir, 'out');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    writeInstallerOutput(out, buildPackages(tree, (n) => readFileSync(join(dist, n))), { mtime: FIXED_DATE });
    return fn({ dir, tree, dist, out, ctx: { treeRoot: tree, distDir: dist, installDir: out } });
  } finally { cleanup(dir); }
}

const byId = (ctx) => Object.fromEntries(runInstallerRules(ctx).map((r) => [r.id, r]));
const failing = (ctx) => Object.entries(byId(ctx)).filter(([, r]) => r.status === 'FAIL').map(([id]) => id);

/** Rewrites a ZIP: fn gets the entries ({ name, dir, data, mode }) and returns the new list. */
function rewriteZip(path, fn) {
  const entries = readZip(readFileSync(path)).map((e) => ({ name: e.name, dir: e.isDir, data: e.data(), mode: e.mode }));
  writeFileSync(path, writeZip(fn(entries), { mtime: FIXED_DATE }));
}

test('a clean output passes every installer rule', () => {
  scenario(({ ctx }) => {
    const r = runInstallerRules(ctx);
    assert.deepEqual(r.map((x) => x.id), INSTALLER_RULE_IDS);
    assert.deepEqual(r.filter((x) => x.status !== 'PASS'), []);
  });
});

test('expectedPackageFiles lists the packages from the tree, independent of the builder', () => {
  scenario(({ tree }) => {
    const { files } = expectedPackageFiles(tree);
    assert.deepEqual(Object.keys(files).sort(), [...NAMES.map((n) => `${n}-install`), 'devran-install', 'skills'].sort());
    assert.ok(files['wiki-pages-install'].includes('wiki-pages-1.0.1.zip'));
    assert.ok(files.skills.includes('guides/author-voice-user-guide.md'));
    assert.ok(!files.skills.some((f) => f.includes('aidd')), 'no skill package for aidd-orchestrator');
  });
});

test('install-files: a missing or an extra file, folder or ZIP fails and is named', () => {
  scenario(({ out, ctx }) => {
    rmSync(join(out, 'casework-install', 'guides', 'CHANGELOG.md'));
    writeFileSync(join(out, 'casework-install', 'extra.txt'), 'x');
    rmSync(join(out, 'wiki-pages-install.zip'));
    writeFileSync(join(out, 'stray.zip'), 'x');
    rmSync(join(out, 'skills'), { recursive: true });
    const d = byId(ctx)['install-files'].details;
    for (const part of ['casework-install/: missing guides/CHANGELOG.md', 'casework-install/: unexpected extra.txt', 'missing wiki-pages-install.zip', 'unexpected stray.zip', 'skills/: missing']) {
      assert.ok(d.some((x) => x.includes(part)), `names: ${part}\n${d.join('\n')}`);
    }
  });
});

test('install-files: a ZIP that lacks a file of its folder, holds an extra one or has an entry outside its root fails', () => {
  scenario(({ out, ctx }) => {
    rewriteZip(join(out, 'casework-install.zip'), (es) => es.filter((e) => e.name !== 'casework-install/README.txt'));
    rewriteZip(join(out, 'wiki-pages-install.zip'), (es) => [...es, { name: 'wiki-pages-install/extra.txt', data: Buffer.from('x'), mode: 0o644 }, { name: 'elsewhere/a.txt', data: Buffer.from('x'), mode: 0o644 }]);
    const d = byId(ctx)['install-files'].details;
    assert.ok(d.includes('casework-install.zip: missing README.txt'), d.join('\n'));
    assert.ok(d.includes('wiki-pages-install.zip: unexpected extra.txt'), d.join('\n'));
    assert.ok(d.includes('wiki-pages-install.zip: elsewhere/a.txt is outside wiki-pages-install/'), d.join('\n'));
  });
});

test('install-zips: a plugin ZIP that differs from dist, a ZIP that differs from its folder or a wrong mode fails', () => {
  scenario(({ out, ctx }) => {
    writeFileSync(join(out, 'casework-install', 'casework-1.0.8.zip'), 'not the dist zip');
    rewriteZip(join(out, 'wiki-pages-install.zip'), (es) => es.map((e) => (e.name === 'wiki-pages-install/README.txt' ? { ...e, data: Buffer.from('changed') } : e)));
    rewriteZip(join(out, 'model-testing-install.zip'), (es) => es.map((e) => (e.name === 'model-testing-install/install.sh' ? { ...e, mode: 0o644 } : e.name === 'model-testing-install/README.txt' ? { ...e, mode: 0o755 } : e)));
    const d = byId(ctx)['install-zips'].details;
    for (const part of ['casework-install/casework-1.0.8.zip: differs from the ZIP in dist', 'wiki-pages-install.zip: README.txt differs from wiki-pages-install/README.txt', 'model-testing-install.zip: install.sh has mode 644, expected 755', 'model-testing-install.zip: README.txt has mode 755, expected 644']) {
      assert.ok(d.some((x) => x.includes(part)), `names: ${part}\n${d.join('\n')}`);
    }
  });
});

test('install-checksums: a wrong hash, a missing line, a duplicate or a malformed line fails, in a package and at the top', () => {
  scenario(({ out, ctx }) => {
    const pkg = join(out, 'devran-install', 'SHA256SUMS.txt');
    const lines = readFileSync(pkg, 'utf8').trimEnd().split('\n');
    lines[0] = `${'0'.repeat(64)}  ${lines[0].split('  ')[1]}`; // wrong hash
    lines.splice(1, 1); // missing line
    lines.push(lines[2], 'garbage'); // duplicate and malformed
    writeFileSync(pkg, lines.join('\n') + '\n');
    writeFileSync(join(out, 'SHA256SUMS.txt'), readFileSync(join(out, 'SHA256SUMS.txt'), 'utf8').split('\n').slice(1).join('\n'));
    const d = byId(ctx)['install-checksums'].details;
    for (const part of ['SHA-256 of aidd-orchestrator-1.0.1.zip differs', 'author-voice-2.0.3.zip is not listed', 'listed twice', 'not "<64 hex>  <file name>"', 'SHA256SUMS.txt: aidd-orchestrator-install.zip is not listed']) {
      assert.ok(d.some((x) => x.includes(part)), `names: ${part}\n${d.join('\n')}`);
    }
  });
});

test('install-scripts: an installer or a CHANGELOG that differs from its source fails, in the folder and in the ZIP', () => {
  scenario(({ out, ctx }) => {
    writeFileSync(join(out, 'casework-install', 'install.sh'), '#!/bin/bash\necho tampered\n');
    rewriteZip(join(out, 'wiki-pages-install.zip'), (es) => es.map((e) => (e.name === 'wiki-pages-install/guides/CHANGELOG.md' ? { ...e, data: Buffer.from('# Changelog: other\n') } : e)));
    writeFileSync(join(out, 'devran-install', 'guides', 'CHANGELOG.md'), '# nothing\n');
    const d = byId(ctx)['install-scripts'].details;
    for (const part of ['casework-install/install.sh: differs from installers/install.sh', 'wiki-pages-install.zip!guides/CHANGELOG.md: differs from plugins/wiki-pages/CHANGELOG.md', 'devran-install/guides/CHANGELOG.md: the CHANGELOG of aidd-orchestrator is missing or out of order']) {
      assert.ok(d.some((x) => x.includes(part)), `names: ${part}\n${d.join('\n')}`);
    }
  });
});

test('install-eol: a CR in a text file fails; install-windows.cmd must be CRLF on every line', () => {
  scenario(({ out, ctx }) => {
    writeFileSync(join(out, 'casework-install', 'README.txt'), 'line\r\n');
    writeFileSync(join(out, 'wiki-pages-install', 'install-windows.cmd'), '@echo off\npause\n'); // LF only
    writeFileSync(join(out, 'author-voice-install', 'install-windows.cmd'), '@echo off\r\npause\n'); // mixed
    rewriteZip(join(out, 'model-testing-install.zip'), (es) => es.map((e) => (e.name === 'model-testing-install/install.ps1' ? { ...e, data: Buffer.from('a\r\nb\r\n') } : e)));
    const d = byId(ctx)['install-eol'].details;
    for (const part of ['casework-install/README.txt: has a CR byte', 'wiki-pages-install/install-windows.cmd: not CRLF on every line', 'author-voice-install/install-windows.cmd: not CRLF on every line', 'model-testing-install.zip!install.ps1: has a CR byte']) {
      assert.ok(d.some((x) => x.includes(part)), `names: ${part}\n${d.join('\n')}`);
    }
  });
});

test('install-eol: binary files (the plugin ZIPs) are skipped, whatever bytes they hold', () => {
  scenario(({ out, ctx }) => {
    assert.equal(byId(ctx)['install-eol'].status, 'PASS');
    const z = join(out, 'casework-install', 'casework-1.0.8.zip');
    writeFileSync(z, Buffer.concat([readFileSync(z), Buffer.from('\r\n')])); // still has NUL bytes in its head
    assert.equal(byId(ctx)['install-eol'].status, 'PASS');
  });
});

test('install-markers: a template marker left in a README or a guide fails; CHANGELOG and installers are not scanned', () => {
  scenario(({ out, ctx }) => {
    writeFileSync(join(out, 'casework-install', 'README.txt'), 'x {{version}}\n');
    writeFileSync(join(out, 'wiki-pages-install', 'guides', 'wiki-pages-user-guide.md'), '{{#if skill}}\n');
    writeFileSync(join(out, 'author-voice-install', 'guides', 'CHANGELOG.md'), 'literal {{braces}} are fine here\n');
    const d = byId(ctx)['install-markers'].details;
    assert.deepEqual(d.sort(), ['casework-install/README.txt', 'wiki-pages-install/guides/wiki-pages-user-guide.md']);
  });
});

test('a missing install dir fails install-files and does not throw', () => {
  scenario(({ tree, dist, dir }) => {
    const r = byId({ treeRoot: tree, distDir: dist, installDir: join(dir, 'nope') });
    assert.equal(r['install-files'].status, 'FAIL');
    assert.match(r['install-files'].details[0], /install dir not found/);
  });
});

test('each rule reports the damage it is about: a folder edit fails the ZIP comparison, an installer edit also the source comparison', () => {
  scenario(({ out, ctx }) => {
    assert.deepEqual(failing(ctx), []);
    writeFileSync(join(out, 'casework-install', 'README.txt'), 'changed text, still LF\n');
    assert.deepEqual(failing(ctx), ['install-zips'], 'the folder no longer equals its ZIP');
    writeFileSync(join(out, 'casework-install', 'install.ps1'), '# changed\n');
    assert.deepEqual(failing(ctx), ['install-zips', 'install-scripts']);
  });
});

test('check-packages --installers: exit 0 for a clean output, exit 1 and the failing rule for a damaged one', () => {
  scenario(({ tree, dist, out }) => {
    const run = () => spawnSync(process.execPath, [CHECK, '--tree', tree, '--dist', dist, '--installers', out], { encoding: 'utf8', timeout: 120_000 });
    let r = run();
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /PASS +install-files:/);
    assert.match(r.stdout, /PASS +install-markers:/);
    writeFileSync(join(out, 'devran-install', 'install.sh'), '#!/bin/bash\n');
    r = run();
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL +install-scripts:/);
    assert.match(r.stdout, /devran-install\/install\.sh: differs from installers\/install\.sh/);
    // Without --installers the install rules do not run.
    r = spawnSync(process.execPath, [CHECK, '--tree', tree, '--dist', dist], { encoding: 'utf8', timeout: 120_000 });
    assert.equal(r.status, 0);
    assert.doesNotMatch(r.stdout, /install-files/);
  });
});

test('privacy-terms also scans installers/ in the tree', () => {
  scenario(({ dir, tree, dist }) => {
    const terms = join(dir, 'terms.txt');
    writeFileSync(terms, 'secretclient\n');
    writeFileSync(join(tree, 'installers', 'guides', 'casework-user-guide.md'), 'about SecretClient here\n');
    const r = rulePrivacyTerms({ treeRoot: tree, distDir: dist, env: { PRIVACY_TERMS_FILE: terms } });
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details.some((d) => d.startsWith('installers/guides/casework-user-guide.md:1:secretclient')), r.details.join('\n'));
  });
});

test('check-installers.mjs: exit 2 without its two folders or with an unknown argument', () => {
  const script = fileURLToPath(new URL('../../scripts/check-installers.mjs', import.meta.url));
  for (const args of [[], ['--installers', 'x'], ['--bogus']]) {
    const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 60_000 });
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stderr}`);
  }
});

test('a tree without installers/ (an LTS branch cut earlier) still passes privacy-terms and check-packages', () => {
  scenario(({ dir, tree, dist }) => {
    rmSync(join(tree, 'installers'), { recursive: true });
    const terms = join(dir, 'terms.txt');
    writeFileSync(terms, 'secretclient\n');
    const r = rulePrivacyTerms({ treeRoot: tree, distDir: dist, env: { PRIVACY_TERMS_FILE: terms } });
    assert.equal(r.status, 'PASS');
    const c = spawnSync(process.execPath, [CHECK, '--tree', tree, '--dist', dist], { encoding: 'utf8', timeout: 120_000 });
    assert.equal(c.status, 0, c.stdout + c.stderr);
  });
});
