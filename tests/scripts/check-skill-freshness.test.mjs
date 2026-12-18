// scripts/check-skill-freshness.mjs: flags dated facts older than the limit; ignores CHANGELOG and undated lines.
// Offline: --links is not used here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCRIPT = join(ROOT, 'scripts', 'check-skill-freshness.mjs');
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

function skill() {
  const dir = mkdtempSync(join(tmpdir(), 'freshness-'));
  mkdirSync(join(dir, 'references'));
  writeFileSync(join(dir, 'references', 'a.md'), [
    'Plugin 0.2.4, read 2026-12-09.',
    'Path observed on 26.1.2, 2026-12-17.',
    'Old snapshot 2026-05-01 of the patch calendar.',
    'A date with no keyword: 2020-01-01.',
    'Announced 2026-06-08 at an event; the page was read later.',
  ].join('\n'));
  writeFileSync(join(dir, 'CHANGELOG.md'), '## 1.0.0 - 2020-01-01\n- checked 2020-01-01\n');
  return dir;
}

test('reports only keyword lines older than the limit, and exits 1', () => {
  const r = run('--dir', skill(), '--today', '2026-12-17', '--max-age-days', '90');
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /stale {2}references\/a\.md:3 {2}dated 2026-05-01/);
  assert.doesNotMatch(r.stdout, /a\.md:1|a\.md:2|a\.md:4|a\.md:5|CHANGELOG/);
  assert.match(r.stdout, /1 stale fact\(s\) older than 90 days as of 2026-12-17/);
});

test('exits 0 when everything is within the limit', () => {
  const r = run('--dir', skill(), '--today', '2026-12-17', '--max-age-days', '365');
  assert.equal(r.status, 0, r.stdout);
});

test('usage errors exit 2', () => {
  assert.equal(run().status, 2);
  assert.equal(run('--dir', 'x', '--today', '17-12-2026').status, 2);
  assert.equal(run('--dir', 'x', '--max-age-days', '0').status, 2);
  assert.equal(run('--dir', skill(), '--today', '2026-99-99').status, 2);
  assert.match(run('--dir', join(tmpdir(), 'no-such-skill')).stderr, /--dir is not a folder/);
});

test('a fresh date does not hide an old one, cells are separate, and unreal dates are reported', () => {
  const dir = mkdtempSync(join(tmpdir(), 'freshness-'));
  writeFileSync(join(dir, 'a.md'), [
    'Pages read 2026-05-01; the claim re-checked 2026-12-17.',
    '| seen on the stack (observed) | 1.2, released 2020-01-01 |',
    'This folder is read-only; released 2020-01-01.',
    'Checked 2026-13-45.',
    'Checked 2062-12-01.',
  ].join('\n'));
  const r = run('--dir', dir, '--today', '2026-12-18');
  assert.match(r.stdout, /a\.md:1 {2}dated 2026-05-01/);
  assert.match(r.stdout, /a\.md:4 {2}dated 2026-13-45 \(not a real date\)/);
  assert.doesNotMatch(r.stdout, /a\.md:2|a\.md:3/);
  assert.match(r.stdout, /a\.md:5 {2}dated 2062-12-01 \(in the future\)/);
  assert.match(r.stdout, /^3 stale/m);
});
