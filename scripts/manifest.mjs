#!/usr/bin/env node
// Prints a sorted manifest of a directory tree: "type mode sha256|- path".
// Exit codes: 0 equal / printed, 1 trees differ (--compare only), 2 usage or input error.
// Usage:
//   node scripts/manifest.mjs <dir> [--exclude <relpath-prefix>]... [--no-mode]
//   node scripts/manifest.mjs --compare <dirA> <dirB> [same options]
import { lstatSync, statSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const sha = (buf) => createHash('sha256').update(buf).digest('hex');

function parseArgs(argv) {
  const o = { compare: false, excludes: [], noMode: false, dirs: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--compare') o.compare = true;
    else if (a === '--no-mode') o.noMode = true;
    else if (a === '--exclude') {
      if (i + 1 >= argv.length) usage('--exclude needs a value');
      o.excludes.push(argv[++i].replace(/^(\.\/)+/, '').replace(/\/+$/, ''));
    } else if (a.startsWith('--')) usage(`unknown option ${a}`);
    else o.dirs.push(a);
  }
  if (o.dirs.length !== (o.compare ? 2 : 1)) usage('wrong number of directories');
  return o;
}

function usage(msg) {
  console.error(`error: ${msg}\nusage: manifest.mjs <dir> [--exclude <prefix>]... [--no-mode]\n       manifest.mjs --compare <dirA> <dirB> [options]`);
  process.exit(2);
}

function isExcluded(rel, excludes) {
  return excludes.some((x) => rel === x || rel.startsWith(x + '/'));
}

function fail(msg) {
  console.error(`error: ${msg}`);
  process.exit(2);
}

function requireDir(d) {
  let ok = false;
  try { ok = statSync(d).isDirectory(); } catch { /* handled below */ }
  if (!ok) fail(`${d}: not a directory or missing`);
}

function manifest(root, opts) {
  const lines = [];
  const matched = new Set();
  const walk = (abs, rel) => {
    for (const name of readdirSync(abs)) {
      const a = join(abs, name);
      const r = rel ? `${rel}/${name}` : name;
      if (r.includes('\n')) fail(`${root}: path contains a newline: ${JSON.stringify(r)}`);
      if (isExcluded(r, opts.excludes)) {
        for (const x of opts.excludes) if (r === x || r.startsWith(x + '/')) matched.add(x);
        console.error(`excluded: ${r}`);
        continue;
      }
      const st = lstatSync(a);
      if (st.isSymbolicLink()) {
        lines.push(`l - ${sha(readlinkSync(a))} ${r}`);
      } else if (st.isDirectory()) {
        lines.push(`d - - ${r}`);
        walk(a, r);
      } else if (st.isFile()) {
        const mode = opts.noMode ? '-' : (st.mode & 0o111 ? '755' : '644');
        lines.push(`f ${mode} ${sha(readFileSync(a))} ${r}`);
      } else {
        lines.push(`o - - ${r}`);
      }
    }
  };
  requireDir(root);
  try { walk(root, ''); } catch (e) { fail(`${root}: ${e.message}`); }
  for (const x of opts.excludes) {
    if (!matched.has(x)) console.error(`warning: exclude matched nothing: ${x}`);
  }
  const key = (l) => l.split(' ').slice(3).join(' ');
  return lines.sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0));
}

function diff(a, b) {
  // Simple unified-style diff via LCS on lines.
  const n = a.length, m = b.length;
  const t = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i++; j++; }
    else if (t[i + 1][j] >= t[i][j + 1]) out.push(`-${a[i++]}`);
    else out.push(`+${b[j++]}`);
  }
  while (i < n) out.push(`-${a[i++]}`);
  while (j < m) out.push(`+${b[j++]}`);
  return out;
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.compare) {
  const lines = manifest(opts.dirs[0], opts);
  if (lines.length) console.log(lines.join('\n'));
} else {
  const [A, B] = opts.dirs;
  const d = diff(manifest(A, opts), manifest(B, opts));
  if (d.length === 0) process.exit(0);
  console.log(`--- ${A}\n+++ ${B}`);
  console.log(d.join('\n'));
  process.exit(1);
}
