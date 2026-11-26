// Rules for the install packages built by scripts/build-installers.mjs (check-packages --installers <dir>).
// The expectations are written out here on purpose: they do not call the builder, so a builder bug shows up as a FAIL.
// Every rule returns { id, title, status, details } like the rules in checks.mjs.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readZip } from './zip.mjs';
import { UPLOAD_CAPABLE_SKILLS, discover, pluginZipName, skillZipName, walkFiles } from './common.mjs';
import { COMBINED_PACKAGE, INSTALLER_FILES, SKILLS_DIR, packageName, toEol } from './installers.mjs';
import { isBinary } from './checks.mjs';

const CHECKSUMS_FILE = 'SHA256SUMS.txt';
const result = (id, title, details) => ({ id, title, status: details.length ? 'FAIL' : 'PASS', details });
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const sorted = (a) => [...a].sort();

export const INSTALLER_RULE_IDS = ['install-files', 'install-zips', 'install-checksums', 'install-scripts', 'install-eol', 'install-markers'];

/** The files each package must hold, as relative POSIX paths. */
export function expectedPackageFiles(treeRoot) {
  const { plugins, skills } = discover(treeRoot);
  const launchers = INSTALLER_FILES.map((f) => f.name);
  const out = {};
  for (const p of plugins) {
    out[packageName(p.name)] = [pluginZipName(p), ...launchers, 'README.txt', CHECKSUMS_FILE, `guides/${p.name}-user-guide.md`, 'guides/CHANGELOG.md'];
  }
  out[COMBINED_PACKAGE] = [
    ...plugins.map(pluginZipName), ...launchers, 'README.txt', CHECKSUMS_FILE,
    ...plugins.map((p) => `guides/${p.name}-user-guide.md`), 'guides/devran-user-guide.md', 'guides/CHANGELOG.md',
  ];
  const skillZips = UPLOAD_CAPABLE_SKILLS.map((n) => skills.find((s) => s.skill === n)).filter(Boolean);
  out[SKILLS_DIR] = [
    ...skillZips.map(skillZipName), CHECKSUMS_FILE,
    ...skillZips.map((s) => `guides/${s.plugin}-user-guide.md`), 'guides/devran-user-guide.md',
  ];
  return { files: out, plugins, skillZips };
}

/** Reads one package folder into Map(rel -> Buffer); null when it is missing. */
function readFolder(dir) {
  if (!existsSync(dir) || !lstatSync(dir).isDirectory()) return null;
  const m = new Map();
  for (const rel of walkFiles(dir).files) m.set(rel, readFileSync(join(dir, ...rel.split('/'))));
  return m;
}

/** Reads one install ZIP into { files: Map(rel -> { data, mode }), outside: [names not under <root>/] }. */
function readInstallZip(path, root) {
  const files = new Map();
  const outside = [];
  for (const e of readZip(readFileSync(path))) {
    if (e.name !== `${root}/` && !e.name.startsWith(`${root}/`)) { outside.push(e.name); continue; }
    if (!e.isDir) files.set(e.name.slice(root.length + 1), { data: e.data(), mode: e.mode });
  }
  return { files, outside };
}

/**
 * Loads everything the rules need once. Problems that stop a rule from running (a missing folder) are
 * reported by install-files, so the other rules skip what is not there.
 */
export function loadInstallerOutput({ treeRoot, distDir, installDir }) {
  const exp = expectedPackageFiles(treeRoot);
  const folders = {};
  const zips = {};
  for (const name of Object.keys(exp.files)) {
    folders[name] = readFolder(join(installDir, name));
    const z = join(installDir, `${name}.zip`);
    if (name !== SKILLS_DIR && existsSync(z)) {
      try { zips[name] = readInstallZip(z, name); } catch (e) { zips[name] = { error: e.message, files: new Map(), outside: [] }; }
    }
  }
  return { exp, folders, zips, distDir, installDir, treeRoot };
}

function ruleFiles(o) {
  const title = 'install output holds exactly the expected folders, ZIPs and files, and each ZIP holds the same files as its folder';
  const d = [];
  const top = new Set(['README.txt', CHECKSUMS_FILE, SKILLS_DIR]);
  for (const n of Object.keys(o.exp.files)) if (n !== SKILLS_DIR) { top.add(n); top.add(`${n}.zip`); }
  if (!existsSync(o.installDir)) return result('install-files', title, [`install dir not found: ${o.installDir}`]);
  const present = new Set(readdirSync(o.installDir));
  for (const n of sorted(top)) if (!present.has(n)) d.push(`missing ${n}`);
  for (const n of sorted(present)) if (!top.has(n)) d.push(`unexpected ${n}`);
  for (const [name, want] of Object.entries(o.exp.files)) {
    const folder = o.folders[name];
    if (!folder) { d.push(`${name}/: missing`); continue; }
    for (const f of sorted(want)) if (!folder.has(f)) d.push(`${name}/: missing ${f}`);
    for (const f of sorted(folder.keys())) if (!want.includes(f)) d.push(`${name}/: unexpected ${f}`);
    const z = o.zips[name];
    if (name === SKILLS_DIR) continue;
    if (!z) continue; // a missing ZIP is reported above
    if (z.error) { d.push(`${name}.zip: ${z.error}`); continue; }
    for (const n of z.outside) d.push(`${name}.zip: ${n} is outside ${name}/`);
    for (const f of sorted(want)) if (!z.files.has(f)) d.push(`${name}.zip: missing ${f}`);
    for (const f of sorted(z.files.keys())) if (!want.includes(f)) d.push(`${name}.zip: unexpected ${f}`);
  }
  return result('install-files', title, d);
}

function ruleZips(o) {
  const title = 'install ZIP bytes equal their folder, plugin and skill ZIPs equal the ones in dist, exec bit only on .sh and .command';
  const d = [];
  const exec = new Set(INSTALLER_FILES.filter((f) => f.mode & 0o111).map((f) => f.name));
  for (const [name, z] of Object.entries(o.zips)) {
    const folder = o.folders[name];
    if (!folder) continue;
    for (const [rel, f] of z.files) {
      const disk = folder.get(rel);
      if (disk && !disk.equals(f.data)) d.push(`${name}.zip: ${rel} differs from ${name}/${rel}`);
      const want = exec.has(rel) ? 0o755 : 0o644;
      if (f.mode !== want) d.push(`${name}.zip: ${rel} has mode ${f.mode === null ? 'none' : f.mode.toString(8)}, expected ${want.toString(8)}`);
    }
  }
  const { plugins, skillZips } = o.exp;
  const distFiles = (name, names) => {
    for (const rel of names) {
      const p = o.distDir ? join(o.distDir, rel) : null;
      if (!p || !existsSync(p)) { d.push(`${rel}: not in dist, cannot compare`); continue; }
      const want = readFileSync(p);
      const inFolder = o.folders[name]?.get(rel);
      if (inFolder && !inFolder.equals(want)) d.push(`${name}/${rel}: differs from the ZIP in dist`);
    }
  };
  for (const p of plugins) distFiles(packageName(p.name), [pluginZipName(p)]);
  distFiles(COMBINED_PACKAGE, plugins.map(pluginZipName));
  distFiles(SKILLS_DIR, skillZips.map(skillZipName));
  return result('install-zips', title, d);
}

const SUMS_LINE = /^([0-9a-f]{64}) {2}([^/\\\r\n]+)$/;

/** Checks one SHA256SUMS.txt text against file bytes: every ZIP listed once, every line true. */
function checkSums(label, text, getBytes, zipNames, d) {
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const listed = new Set();
  lines.forEach((line, i) => {
    const m = SUMS_LINE.exec(line);
    if (!m) { d.push(`${label}:${i + 1}: not "<64 hex>  <file name>"`); return; }
    if (listed.has(m[2])) { d.push(`${label}:${i + 1}: ${m[2]} listed twice`); return; }
    listed.add(m[2]);
    const bytes = getBytes(m[2]);
    if (!bytes) d.push(`${label}:${i + 1}: ${m[2]} is not there`);
    else if (sha(bytes) !== m[1]) d.push(`${label}: SHA-256 of ${m[2]} differs`);
  });
  for (const z of zipNames) if (!listed.has(z)) d.push(`${label}: ${z} is not listed`);
}

function ruleChecksums(o) {
  const title = `${CHECKSUMS_FILE} of every package and of the output matches the ZIPs next to it, and lists every ZIP once`;
  const d = [];
  for (const [name, folder] of Object.entries(o.folders)) {
    if (!folder) continue;
    const sums = folder.get(CHECKSUMS_FILE);
    if (!sums) continue; // install-files reports it
    checkSums(`${name}/${CHECKSUMS_FILE}`, sums.toString('utf8'), (n) => folder.get(n), [...folder.keys()].filter((n) => n.endsWith('.zip') && !n.includes('/')), d);
  }
  const topSums = join(o.installDir, CHECKSUMS_FILE);
  if (existsSync(topSums)) {
    const zipNames = Object.keys(o.exp.files).filter((n) => n !== SKILLS_DIR).map((n) => `${n}.zip`);
    checkSums(CHECKSUMS_FILE, readFileSync(topSums, 'utf8'), (n) => (existsSync(join(o.installDir, n)) ? readFileSync(join(o.installDir, n)) : null), zipNames, d);
  }
  return result('install-checksums', title, d);
}

function ruleScripts(o) {
  const title = 'installers and CHANGELOG.md in every package equal their sources (installers/ and plugins/<name>/CHANGELOG.md), in folders and ZIPs';
  const d = [];
  const source = {};
  for (const f of INSTALLER_FILES) {
    const p = join(o.treeRoot, 'installers', f.name);
    if (!existsSync(p)) { d.push(`installers/${f.name}: missing in the tree`); continue; }
    source[f.name] = Buffer.from(toEol(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''), f.eol), 'utf8');
  }
  const changelog = (n) => {
    const p = join(o.treeRoot, 'plugins', n, 'CHANGELOG.md');
    return existsSync(p) ? Buffer.from(toEol(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''), 'lf'), 'utf8') : null;
  };
  const views = (name) => [[`${name}/`, o.folders[name]], [`${name}.zip!`, o.zips[name] && new Map([...o.zips[name].files].map(([k, v]) => [k, v.data]))]];
  for (const name of Object.keys(o.exp.files)) {
    if (name === SKILLS_DIR) continue;
    for (const [label, files] of views(name)) {
      if (!files) continue;
      for (const [n, want] of Object.entries(source)) {
        const got = files.get(n);
        if (got && !got.equals(want)) d.push(`${label}${n}: differs from installers/${n}`);
      }
      if (name !== COMBINED_PACKAGE) {
        const plugin = name.slice(0, -'-install'.length);
        const want = changelog(plugin);
        const got = files.get('guides/CHANGELOG.md');
        if (got && want && !got.equals(want)) d.push(`${label}guides/CHANGELOG.md: differs from plugins/${plugin}/CHANGELOG.md`);
      } else {
        const got = files.get('guides/CHANGELOG.md');
        if (got) {
          const text = got.toString('utf8');
          let at = 0;
          for (const p of o.exp.plugins) {
            const want = changelog(p.name);
            const i = want ? text.indexOf(want.toString('utf8').trim(), at) : -1;
            if (i < 0) d.push(`${label}guides/CHANGELOG.md: the CHANGELOG of ${p.name} is missing or out of order`); else at = i;
          }
        }
      }
    }
  }
  return result('install-scripts', title, d);
}

/** All text entries of folders and install ZIPs as [label, name, Buffer]. */
function textEntries(o) {
  const out = [];
  for (const [name, folder] of Object.entries(o.folders)) {
    if (!folder) continue;
    for (const [rel, buf] of folder) out.push([`${name}/${rel}`, rel, buf]);
  }
  for (const [name, z] of Object.entries(o.zips)) {
    for (const [rel, f] of z.files) out.push([`${name}.zip!${rel}`, rel, f.data]);
  }
  const top = join(o.installDir, 'README.txt');
  if (existsSync(top)) out.push(['README.txt', 'README.txt', readFileSync(top)]);
  return out.filter(([, , buf]) => !isBinary(buf));
}

function ruleEol(o) {
  const title = 'text files in the packages and ZIPs have no CR byte, except install-windows.cmd, which has CRLF on every line';
  const d = [];
  for (const [label, rel, buf] of textEntries(o)) {
    const cmd = rel === 'install-windows.cmd';
    if (!cmd) { if (buf.includes(0x0d)) d.push(`${label}: has a CR byte`); continue; }
    const text = buf.toString('latin1');
    if (/(^|[^\r])\n/.test(text) || /\r(?!\n)/.test(text)) d.push(`${label}: not CRLF on every line`);
    if (!text.includes('\r\n')) d.push(`${label}: no CRLF at all`);
  }
  return result('install-eol', title, d);
}

function ruleMarkers(o) {
  const title = 'no template marker ({{ or }}) is left in a README.txt or a guide of the packages';
  const d = [];
  for (const [label, rel, buf] of textEntries(o)) {
    if (!(rel.endsWith('README.txt') || rel.endsWith('-user-guide.md'))) continue;
    const t = buf.toString('utf8');
    if (t.includes('{{') || t.includes('}}')) d.push(label);
  }
  return result('install-markers', title, d);
}

export function runInstallerRules(ctx) {
  const o = loadInstallerOutput(ctx);
  return [ruleFiles(o), ruleZips(o), ruleChecksums(o), ruleScripts(o), ruleEol(o), ruleMarkers(o)];
}
