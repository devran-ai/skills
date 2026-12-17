#!/usr/bin/env node
// Lists version facts in a skill that are older than a set age, and optionally links that no longer answer.
// Run it before a skill release (docs/maintenance.md, "Freshness check"). It reads files only; --links makes HEAD requests.
// Usage: node scripts/check-skill-freshness.mjs --dir <skill dir> [--max-age-days 90] [--today YYYY-MM-DD] [--links]
// A dated fact is a date (YYYY-MM-DD) that follows, within 40 characters, one of: read, checked, observed, verified,
// snapshot. Other dates (an announcement, a release) are not verification dates and are ignored.
// Exit: 0 nothing to report, 1 stale facts or dead links, 2 usage error.
import './lib/require-node.mjs';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function usage(msg) {
  console.error(`check-skill-freshness: ${msg}`);
  console.error('usage: node scripts/check-skill-freshness.mjs --dir <skill dir> [--max-age-days 90] [--today YYYY-MM-DD] [--links]');
  process.exit(2);
}

const args = process.argv.slice(2);
const opts = { maxAge: 90, today: new Date().toISOString().slice(0, 10), links: false, dir: null };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--dir') opts.dir = args[++i];
  else if (a === '--max-age-days') opts.maxAge = Number(args[++i]);
  else if (a === '--today') opts.today = args[++i];
  else if (a === '--links') opts.links = true;
  else usage(`unknown argument ${a}`);
}
if (!opts.dir) usage('--dir is required');
if (!Number.isInteger(opts.maxAge) || opts.maxAge < 1) usage('--max-age-days must be a positive whole number');
if (!/^\d{4}-\d{2}-\d{2}$/.test(opts.today || '')) usage('--today must be YYYY-MM-DD');

const DAY = 86_400_000;
const today = Date.parse(`${opts.today}T00:00:00Z`);
const DATED = /\b(?:read|checked|observed|verified|snapshot|re-checked)\b[^\n]{0,40}?\b(20\d{2}-\d{2}-\d{2})\b/gi;
const URL_RE = /https?:\/\/[^\s)<>`"']+/g;

function files(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (name.endsWith('.md')) out.push(p);
  }
  return out;
}

const stale = [];
const urls = new Map();
for (const f of files(opts.dir)) {
  if (/CHANGELOG\.md$/.test(f)) continue; // history, not a claim about today
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const where = `${relative(opts.dir, f)}:${i + 1}`;
    const dates = [...line.matchAll(DATED)].map((m) => m[1]);
    if (dates.length) {
      const newest = dates.sort().at(-1);
      const age = Math.floor((today - Date.parse(`${newest}T00:00:00Z`)) / DAY);
      if (age > opts.maxAge) stale.push({ where, newest, age });
    }
    for (const m of line.matchAll(URL_RE)) {
      const u = m[0].replace(/[.,;:]+$/, '');
      if (!urls.has(u)) urls.set(u, where);
    }
  });
}

for (const s of stale) console.log(`stale  ${s.where}  last dated ${s.newest} (${s.age} days)`);

let dead = 0;
if (opts.links) {
  for (const [u, where] of urls) {
    let status;
    try {
      let r = await fetch(u, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15_000) });
      if (r.status === 405 || r.status === 403) r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15_000) });
      status = r.status;
    } catch (e) {
      status = e.name === 'TimeoutError' ? 'timeout' : 'error';
    }
    if (typeof status !== 'number' || status >= 400) {
      dead++;
      console.log(`link   ${where}  ${status}  ${u}`);
    }
  }
}

console.log(`${stale.length} stale fact(s) older than ${opts.maxAge} days as of ${opts.today}${opts.links ? `; ${dead} of ${urls.size} link(s) failed` : `; ${urls.size} link(s) not checked (use --links)`}`);
process.exit(stale.length || dead ? 1 : 0);
