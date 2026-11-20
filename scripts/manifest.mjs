#!/usr/bin/env node
// Prints a sorted manifest of a directory tree: "type mode sha256|- path".
// Exit codes: 0 equal / printed, 1 trees differ (--compare only), 2 usage or input error.
// Output is written synchronously, so a pipe never receives a truncated manifest or diff.
// Usage:
//   node scripts/manifest.mjs <dir> [--exclude <relpath-prefix>]... [--no-mode]
//   node scripts/manifest.mjs --compare <dirA> <dirB> [same options]
import './lib/require-node.mjs'; // Node too old: exits 2, the same code as a usage error
import { lstatSync, statSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { guardOutput, writeAllSync } from './lib/io.mjs';

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const out = (text) => writeAllSync(1, text + '\n');
const err = (text) => writeAllSync(2, text + '\n');
const normExclude = (x) => x.replace(/\/{2,}/g, '/').replace(/^(\.\/|\/)+/, '').replace(/\/+$/, '');

function parseArgs(argv) {
  const o = { compare: false, excludes: [], noMode: false, dirs: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--compare') o.compare = true;
    else if (a === '--no-mode') o.noMode = true;
    else if (a === '--exclude') {
      if (i + 1 >= argv.length) usage('--exclude needs a value');
      const raw = argv[++i];
      const x = normExclude(raw);
      if (x === '') usage(`--exclude ${JSON.stringify(raw)} normalises to the empty path (it would exclude everything)`);
      o.excludes.push(x);
    } else if (a.startsWith('--')) usage(`unknown option ${a}`);
    else o.dirs.push(a);
  }
  if (o.dirs.length !== (o.compare ? 2 : 1)) usage('wrong number of directories');
  return o;
}

function usage(msg) {
  err(`error: ${msg}\nusage: manifest.mjs <dir> [--exclude <prefix>]... [--no-mode]\n       manifest.mjs --compare <dirA> <dirB> [options]`);
  process.exit(2);
}

function isExcluded(rel, excludes) {
  return excludes.some((x) => rel === x || rel.startsWith(x + '/'));
}

function fail(msg) {
  err(`error: ${msg}`);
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
  // In --compare mode every message names the root it refers to; single-dir output is unchanged.
  const tag = opts.compare ? ` [${root}]` : '';
  const walk = (abs, rel) => {
    for (const name of readdirSync(abs)) {
      const a = join(abs, name);
      const r = rel ? `${rel}/${name}` : name;
      if (isExcluded(r, opts.excludes)) {
        // An exclude nested under an excluded directory counts as matched too.
        for (const x of opts.excludes) {
          if (r === x || r.startsWith(x + '/') || x.startsWith(r + '/')) matched.add(x);
        }
        err(`excluded: ${r.includes('\n') ? JSON.stringify(r) : r}${tag}`);
        continue;
      }
      if (r.includes('\n')) fail(`${root}: path contains a newline: ${JSON.stringify(r)}`);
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
    if (!matched.has(x)) err(`warning: exclude matched nothing: ${x}${tag}`);
  }
  return lines.sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0));
}

const key = (l) => l.split(' ').slice(3).join(' ');

// Both manifests are sorted by path, so a linear merge gives the diff (no quadratic table).
function diff(a, b) {
  const res = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length) { res.push(`-${a[i++]}`); continue; }
    if (i >= a.length) { res.push(`+${b[j++]}`); continue; }
    const ka = key(a[i]), kb = key(b[j]);
    if (ka === kb) {
      if (a[i] !== b[j]) res.push(`-${a[i]}`, `+${b[j]}`);
      i++; j++;
    } else if (ka < kb) res.push(`-${a[i++]}`);
    else res.push(`+${b[j++]}`);
  }
  return res;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.compare) {
    const lines = manifest(opts.dirs[0], opts);
    if (lines.length) out(lines.join('\n'));
    return 0;
  }
  const [A, B] = opts.dirs;
  const d = diff(manifest(A, opts), manifest(B, opts));
  if (d.length === 0) return 0;
  out(`--- ${A}\n+++ ${B}\n${d.join('\n')}`);
  return 1;
}

process.exitCode = guardOutput(main);
