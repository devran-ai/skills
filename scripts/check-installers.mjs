#!/usr/bin/env node
// Runs the built install packages for real, in an isolated Claude config dir and an isolated DEST, and checks what
// they install. Needs the Claude Code CLI ($CLAUDE_BIN, default "claude" on PATH); calls no model and needs no login.
// Usage: node scripts/check-installers.mjs --installers <dir> --dist <dir>
//   --installers  the output of scripts/build-installers.mjs
//   --dist        the folder build-dist wrote; the installed trees are compared with the plugin ZIPs in it
// Scenarios (docs/ci.md, job "installer"):
//   a  the combined package installs all plugins; each installed tree equals its plugin ZIP
//   b  a per-plugin package installs exactly its plugin; a second package adds the second one
//   c  naming a plugin whose ZIP is not in the package fails and changes nothing
//   d  Windows only: a running process named claude blocks install and uninstall; -Force passes
//   e  --uninstall removes every Devran plugin and the devran marketplace
//   f  the double-click launcher works without a terminal: install-windows.cmd without stdin (Windows),
//      install-mac.command with only Enter on stdin (macOS and Linux)
// Every child process gets its own CLAUDE_CONFIG_DIR and DEST under the system temp dir; the real ~/.claude and
// ~/claude-plugins are never touched. Exit: 0 all scenarios passed, 1 a scenario failed, 2 usage error.
import './lib/require-node.mjs';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { parseArgs, run } from './lib/common.mjs';
import { compareTrees } from './lib/parity.mjs';
import { extractZip } from './lib/zip.mjs';

const WIN = process.platform === 'win32';
const CLAUDE_BIN = process.env.CLAUDE_BIN || 'claude';
const INSTALL_TIMEOUT_MS = 600_000;

const args = (() => {
  try { return parseArgs(process.argv.slice(2), { installers: { default: null }, dist: { default: null } }); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
})();
if (!args.installers || !args.dist) { console.error('usage: check-installers.mjs --installers <dir> --dist <dir>'); process.exit(2); }
const installersDir = resolve(args.installers);
const distDir = resolve(args.dist);

const root = mkdtempSync(join(tmpdir(), 'devran-e2e-'));
let counter = 0;
const fresh = (label) => { const d = join(root, `${String(++counter).padStart(2, '0')}-${label}`); mkdirSync(d, { recursive: true }); return d; };

/** PATH that finds `claude`: a shim dir (POSIX) or the CLI's folder (Windows) in front of the current PATH. */
function pathWithClaude() {
  const key = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') ?? 'PATH';
  let front = null;
  if (CLAUDE_BIN !== 'claude') {
    if (WIN) front = dirname(resolve(CLAUDE_BIN));
    else {
      front = join(root, 'shim');
      mkdirSync(front, { recursive: true });
      writeFileSync(join(front, 'claude'), `#!/bin/sh\nexec "${CLAUDE_BIN}" "$@"\n`);
      chmodSync(join(front, 'claude'), 0o755);
    }
  }
  return { key, value: front ? `${front}${delimiter}${process.env[key]}` : process.env[key] };
}
const PATHVAR = pathWithClaude();

/** One isolated world: config dir, DEST and a work dir for unpacked packages. */
function world(label) {
  const w = fresh(label);
  const cfg = join(w, 'config');
  const dest = join(w, 'dest');
  const unz = join(w, 'packages');
  for (const d of [cfg, dest, unz]) mkdirSync(d);
  const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg, DEST: dest, [PATHVAR.key]: PATHVAR.value };
  delete env.CLAUDE_BIN; // the installer finds `claude` on PATH like a user would
  return { cfg, dest, unz, env };
}

function unpack(w, name) {
  extractZip(readFileSync(join(installersDir, `${name}.zip`)), w.unz);
  return join(w.unz, name);
}

/** Runs an installer of an unpacked package. options: { uninstall, force } and plugin names. */
function install(w, pkgDir, plugins = [], { uninstall = false, force = false, input } = {}) {
  let cmd; let argv;
  if (WIN) {
    cmd = 'powershell';
    argv = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(pkgDir, 'install.ps1'), ...plugins, ...(uninstall ? ['-Uninstall'] : []), ...(force ? ['-Force'] : [])];
  } else {
    cmd = 'bash';
    argv = [join(pkgDir, 'install.sh'), ...plugins, ...(uninstall ? ['--uninstall'] : [])];
  }
  const r = run(cmd, argv, { cwd: pkgDir, env: w.env, input: input ?? '', timeout: INSTALL_TIMEOUT_MS });
  return { status: r.status, out: `${r.stdout}${r.stderr}`, timedOut: r.timedOut };
}

const tail = (text, n = 25) => text.split('\n').slice(-n).join('\n');
/** The Result part of an installer's output: from its heading to the "Done." line. */
const resultBlock = (out) => { const i = out.indexOf('==> Result'); const j = out.indexOf('Done.', i); return i < 0 ? '' : out.slice(i, j < 0 ? undefined : j); };
/** The Result block lists each plugin of the devran marketplace once, with one Status line each, and nothing else. */
function checkResultBlock(out, expected, d, label) {
  const block = resultBlock(out);
  const headers = block.split('\n').filter((l) => /@devran\s*$/.test(l)).length;
  const statuses = block.split('\n').filter((l) => /^\s*Status:/.test(l)).length;
  if (headers !== expected || statuses !== expected) d.push(`${label}: the Result block shows ${headers} plugin(s) and ${statuses} Status line(s), expected ${expected} of each\n${tail(block, 20)}`);
  if (WIN && /[^\x00-\x7f]/.test(out)) d.push(`${label}: the output contains characters outside ASCII (a Windows console shows them as garbage)`);
}
const installedIds = (w) => {
  const f = join(w.cfg, 'plugins', 'installed_plugins.json');
  return existsSync(f) ? Object.keys(JSON.parse(readFileSync(f, 'utf8')).plugins ?? {}).sort() : [];
};
const marketplaceListed = (w) => {
  const f = join(w.cfg, 'plugins', 'known_marketplaces.json');
  return existsSync(f) && Object.keys(JSON.parse(readFileSync(f, 'utf8'))).includes('devran');
};
const devranPlugins = (w) => {
  const d = join(w.dest, 'devran', 'plugins');
  return existsSync(d) ? readdirSync(d).sort() : [];
};

// Plugin names and versions come from the plugin ZIPs in dist (<name>-<x.y.z>.zip).
const pluginZips = readdirSync(distDir).filter((n) => /^.+-\d+\.\d+\.\d+\.zip$/.test(n)).sort();
const plugins = pluginZips.map((z) => { const m = /^(.+)-(\d+\.\d+\.\d+)\.zip$/.exec(z); return { name: m[1], version: m[2], zip: z }; });
if (plugins.length < 2) { console.error(`error: fewer than two plugin ZIPs in ${distDir}`); process.exit(2); }

/** The installed tree of a plugin equals its plugin ZIP in dist. */
function compareInstalled(w, p, d) {
  const ref = fresh(`ref-${p.name}`);
  extractZip(readFileSync(join(distDir, p.zip)), ref);
  const installed = join(w.cfg, 'plugins', 'cache', 'devran', p.name, p.version);
  const cmp = compareTrees(join(ref, p.name), installed);
  if (cmp.status !== 'same') d.push(`${p.name}: installed tree differs from ${p.zip}: ${cmp.status} ${cmp.diff.split('\n').slice(0, 6).join(' | ')}`);
}

const ids = (names) => names.map((n) => `${n}@devran`).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const scenarios = [];
const scenario = (id, title, fn) => scenarios.push({ id, title, fn });

scenario('a', 'the combined package installs all plugins, each equal to its plugin ZIP', () => {
  const d = []; const w = world('a');
  const r = install(w, unpack(w, 'devran-install'));
  if (r.status !== 0) d.push(`installer exit ${r.status}${r.timedOut ? ' (timed out)' : ''}\n${tail(r.out)}`);
  if (!same(installedIds(w), ids(plugins.map((p) => p.name)))) d.push(`installed: [${installedIds(w).join(' ')}]`);
  for (const p of plugins) compareInstalled(w, p, d);
  return d;
});

scenario('b', 'a per-plugin package installs exactly its plugin; a second package adds the second one', () => {
  const d = []; const w = world('b');
  const [p1, p2] = plugins;
  let r = install(w, unpack(w, `${p1.name}-install`));
  if (r.status !== 0) d.push(`${p1.name}: installer exit ${r.status}\n${tail(r.out)}`);
  if (!same(installedIds(w), ids([p1.name]))) d.push(`after ${p1.name}: installed [${installedIds(w).join(' ')}], expected only ${p1.name}`);
  r = install(w, unpack(w, `${p2.name}-install`));
  if (r.status !== 0) d.push(`${p2.name}: installer exit ${r.status}\n${tail(r.out)}`);
  if (!same(installedIds(w), ids([p1.name, p2.name]))) d.push(`after ${p2.name}: installed [${installedIds(w).join(' ')}], expected ${p1.name} and ${p2.name}`);
  checkResultBlock(r.out, 2, d, `after ${p2.name}`);
  for (const p of [p1, p2]) compareInstalled(w, p, d);
  return d;
});

scenario('c', 'a plugin name whose ZIP is not in the package fails with a non-zero exit and changes nothing', () => {
  const d = []; const w = world('c');
  const [p1, p2] = plugins;
  const pkg = unpack(w, `${p1.name}-install`);
  let r = install(w, pkg, [p2.name]);
  if (r.status === 0 || r.status === null) d.push(`empty config: exit ${r.status}, expected non-zero`);
  if (installedIds(w).length || existsSync(join(w.dest, 'devran'))) d.push('empty config: something was installed or created');
  r = install(w, pkg);
  if (r.status !== 0) d.push(`could not install ${p1.name}: exit ${r.status}\n${tail(r.out)}`);
  const before = { ids: installedIds(w), plugins: devranPlugins(w) };
  r = install(w, pkg, [p2.name]);
  if (r.status === 0 || r.status === null) d.push(`installed config: exit ${r.status}, expected non-zero`);
  if (!same(installedIds(w), before.ids) || !same(devranPlugins(w), before.plugins)) d.push('installed config: the installed state changed');
  return d;
});

if (WIN) {
  scenario('d', 'a running process named claude blocks install and uninstall; -Force passes', async () => {
    const d = []; const w = world('d');
    const [p1] = plugins;
    const pkg = unpack(w, `${p1.name}-install`);
    let r = install(w, pkg);
    if (r.status !== 0) { d.push(`first install: exit ${r.status}\n${tail(r.out)}`); return d; }
    const fakeDir = fresh('fake');
    const fake = join(fakeDir, 'claude.exe');
    copyFileSync(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'PING.EXE'), fake);
    const child = spawn(fake, ['-n', '300', '127.0.0.1'], { stdio: 'ignore', windowsHide: true });
    try {
      await new Promise((ok) => setTimeout(ok, 2000));
      const before = { ids: installedIds(w), plugins: devranPlugins(w) };
      r = install(w, pkg);
      if (r.status === 0 || !/Claude is running/.test(r.out)) d.push(`install while claude runs: exit ${r.status}, expected a refusal naming the running Claude\n${tail(r.out, 8)}`);
      r = install(w, pkg, [], { uninstall: true });
      if (r.status === 0 || !/Claude is running/.test(r.out)) d.push(`uninstall while claude runs: exit ${r.status}, expected a refusal\n${tail(r.out, 8)}`);
      if (!same(installedIds(w), before.ids) || !same(devranPlugins(w), before.plugins)) d.push('a blocked run changed the installed state');
      r = install(w, pkg, [], { force: true });
      if (r.status !== 0) d.push(`-Force install: exit ${r.status}\n${tail(r.out)}`);
      r = install(w, pkg, [], { uninstall: true, force: true });
      if (r.status !== 0) d.push(`-Force uninstall: exit ${r.status}\n${tail(r.out)}`);
      if (installedIds(w).length) d.push(`after -Force uninstall: still installed [${installedIds(w).join(' ')}]`);
    } finally {
      child.kill();
    }
    return d;
  });
}

scenario('e', '--uninstall removes every Devran plugin and the devran marketplace', () => {
  const d = []; const w = world('e');
  const pkg = unpack(w, 'devran-install');
  let r = install(w, pkg);
  if (r.status !== 0) { d.push(`install: exit ${r.status}\n${tail(r.out)}`); return d; }
  r = install(w, pkg, [], { uninstall: true });
  if (r.status !== 0) d.push(`uninstall: exit ${r.status}\n${tail(r.out)}`);
  if (installedIds(w).length) d.push(`still installed: [${installedIds(w).join(' ')}]`);
  if (marketplaceListed(w)) d.push('the devran marketplace is still registered');
  if (existsSync(join(w.dest, 'devran'))) d.push('DEST/devran still exists');
  if (!readdirSync(w.dest).some((n) => n.startsWith('devran.removed-'))) d.push('no DEST/devran.removed-* folder was kept');
  return d;
});

scenario('f', WIN ? 'install-windows.cmd installs without a terminal (no stdin)' : 'install-mac.command installs with only Enter on stdin', () => {
  const d = []; const w = world('f');
  const [p1] = plugins;
  const pkg = unpack(w, `${p1.name}-install`);
  const r = WIN
    ? run('cmd.exe', ['/c', 'install-windows.cmd'], { cwd: pkg, env: w.env, input: '', timeout: INSTALL_TIMEOUT_MS })
    : run('bash', [join(pkg, 'install-mac.command')], { cwd: pkg, env: w.env, input: '\n', timeout: INSTALL_TIMEOUT_MS });
  if (r.status !== 0) d.push(`exit ${r.status}${r.timedOut ? ' (timed out)' : ''}\n${tail(`${r.stdout}${r.stderr}`)}`);
  if (!same(installedIds(w), ids([p1.name]))) d.push(`installed: [${installedIds(w).join(' ')}], expected ${p1.name}`);
  return d;
});

let failed = 0;
try {
  const version = run(CLAUDE_BIN === 'claude' ? 'claude' : CLAUDE_BIN, ['--version']);
  if (version.status !== 0) { console.error(`error: ${CLAUDE_BIN} --version failed`); process.exit(2); }
  console.log(`claude ${version.stdout.trim()}; installers ${installersDir}; dist ${distDir}; work dir ${root}`);
  for (const s of scenarios) {
    let details;
    try { details = await s.fn(); } catch (e) { details = [`threw: ${e.stack ?? e.message}`]; }
    if (details.length) failed++;
    console.log(`${details.length ? 'FAIL' : 'PASS'} ${s.id}: ${s.title}`);
    for (const x of details) console.log(`     - ${x.replace(/\n/g, '\n       ')}`);
  }
  console.log(`\nsummary: ${scenarios.length - failed} PASS, ${failed} FAIL`);
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
process.exit(failed ? 1 : 0);
