#!/usr/bin/env node
// Checks the plugin tree at a commit and the built ZIPs. Exits non-zero on any FAIL.
// Usage: node scripts/check-packages.mjs [--dist <dir>] [--commit <rev>] [--repo <dir>] [--tree <dir>]
//   --tree <dir> checks a directory that contains plugins/ instead of exporting a commit.
// Env: PRIVACY_TERMS_FILE = one term per line (# comments); "re:<regex>" lines are case-sensitive regular
//   expressions, other lines literal case-insensitive terms; unset = UNCHECKED; an invalid regex exits 2.
import './lib/require-node.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { git, parseArgs, run } from './lib/common.mjs';
import { UsageError, runAllRules } from './lib/checks.mjs';

function exportCommit(repo, rev, tmp) {
  const sha = git(repo, ['rev-parse', '--verify', `${rev}^{commit}`]).stdout.trim();
  const tarFile = join(tmp, 'export.tar');
  git(repo, ['archive', '--format=tar', '-o', tarFile, sha, 'plugins/']);
  const dir = join(tmp, 'tree');
  run('mkdir', ['-p', dir]);
  const x = run('tar', ['-xf', tarFile, '-C', dir]);
  if (x.status !== 0) throw new Error(`tar extract failed: ${x.stderr.trim()}`);
  return { dir, sha };
}

function main() {
  const args = parseArgs(process.argv.slice(2), {
    dist: { default: 'dist' }, commit: { default: 'HEAD' }, repo: { default: '.' }, tree: { default: null },
  });
  const tmp = mkdtempSync(join(tmpdir(), 'devran-check-'));
  try {
    let treeRoot = args.tree ? resolve(args.tree) : null;
    let label = `tree ${treeRoot}`;
    if (!treeRoot) {
      const ex = exportCommit(resolve(args.repo), args.commit, tmp);
      treeRoot = ex.dir;
      label = `commit ${ex.sha}`;
    }
    const distDir = resolve(args.dist);
    console.log(`checking ${label}; dist ${distDir}`);
    const results = runAllRules({ treeRoot, distDir, env: process.env });
    for (const r of results) {
      console.log(`${r.status.padEnd(9)} ${r.id}: ${r.title}`);
      if (r.note) console.log(`          ${r.note}`);
      for (const d of r.details) console.log(`          - ${d}`);
    }
    const fails = results.filter((r) => r.status === 'FAIL').map((r) => r.id);
    const unchecked = results.filter((r) => r.status === 'UNCHECKED').map((r) => r.id);
    console.log(`\nsummary: ${results.length - fails.length - unchecked.length} PASS, ${fails.length} FAIL${fails.length ? ` (${fails.join(', ')})` : ''}, ${unchecked.length} UNCHECKED${unchecked.length ? ` (${unchecked.join(', ')})` : ''}`);
    process.exitCode = fails.length ? 1 : 0;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
