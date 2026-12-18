#!/usr/bin/env node
// Lists version facts in a skill that are older than a set age, and optionally links that no longer answer.
// Run it before a skill release (docs/maintenance.md, "Freshness check"). It reads files only; --links makes HEAD requests.
// Usage: node scripts/check-skill-freshness.mjs --dir <skill dir> [--max-age-days 90] [--today YYYY-MM-DD] [--links]
// A dated fact is a date (YYYY-MM-DD) that follows, within 40 characters and in the same table cell, one of: read,
// checked, observed, verified, snapshot, results. Every such date is judged, so a fresh date never hides an old one. Other dates (an announcement, a release) are not verification dates and are ignored.
// Exit: 0 nothing to report, 1 stale facts or dead links, 2 usage error.
import './lib/require-node.mjs';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function usage(msg) {
  console.error(`check-skill-freshness: ${msg}`);
  console.error('usage: node scripts/check-skill-freshness.mjs --dir <skill dir> [--max-age-days 90] [--today YYYY-MM-DD] [--links]');
  process.exit(2);
}

function isDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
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
if (!isDate(opts.today)) usage('--today must be a real date, YYYY-MM-DD');
if (!existsSync(opts.dir) || !statSync(opts.dir).isDirectory()) usage(`--dir is not a folder: ${opts.dir}`);

const DAY = 86_400_000;
const today = Date.parse(`${opts.today}T00:00:00Z`);
const DATED = /\b(?:read(?!-)|checked|observed|verified|snapshot|results)\b[^\n|]{0,40}?\b(20\d{2}-\d{2}-\d{2})\b/gi;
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
    const where = `${relative(opts.dir, f).replaceAll('\\', '/')}:${i + 1}`;
    for (const date of new Set([...line.matchAll(DATED)].map((m) => m[1]))) {
      if (!isDate(date)) { stale.push({ where, date, age: null }); continue; }
      const age = Math.floor((today - Date.parse(`${date}T00:00:00Z`)) / DAY);
      if (age > opts.maxAge || age < 0) stale.push({ where, date, age });
    }
    for (const m of line.matchAll(URL_RE)) {
      const u = m[0].replace(/[.,;:]+$/, '');
      if (!urls.has(u)) urls.set(u, where);
    }
  });
}

for (const s of stale) console.log(`stale  ${s.where}  dated ${s.date} (${s.age === null ? 'not a real date' : s.age < 0 ? 'in the future' : `${s.age} days`})`);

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
