#!/usr/bin/env node
// Builds deterministic release assets (plugin ZIPs, skill ZIPs, SHA256SUMS.txt) from one commit.
// Usage: node scripts/build-dist.mjs [--commit <rev>] [--out <dir>] [--repo <dir>]
// The commit is exported with `git archive`; the working tree is never packaged.
// ZIPs are release assets only: dist/ is gitignored and never committed.
import './lib/require-node.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildFromTree } from './lib/build.mjs';
import { git, parseArgs, run } from './lib/common.mjs';

function main() {
  const args = parseArgs(process.argv.slice(2), {
    commit: { default: 'HEAD' }, out: { default: 'dist' }, repo: { default: '.' },
  });
  const repo = resolve(args.repo);
  const sha = git(repo, ['rev-parse', '--verify', `${args.commit}^{commit}`]).stdout.trim();
  const epoch = Number(git(repo, ['show', '-s', '--format=%ct', sha]).stdout.trim());
  const mtime = new Date(epoch * 1000); // committer date; DOS time is stored in UTC
  const tmp = mkdtempSync(join(tmpdir(), 'devran-build-'));
  try {
    const tarFile = join(tmp, 'export.tar');
    git(repo, ['archive', '--format=tar', '-o', tarFile, sha, 'plugins/']);
    const exportDir = join(tmp, 'tree');
    run('mkdir', ['-p', exportDir]);
    const x = run('tar', ['-xf', tarFile, '-C', exportDir]);
    if (x.status !== 0) throw new Error(`tar extract failed: ${x.stderr.trim()}`);
    const out = resolve(args.out);
    const results = buildFromTree(exportDir, out, { mtime });
    console.log(`commit ${sha}`);
    console.log(`timestamp ${mtime.toISOString()}`);
    for (const r of results) console.log(`${r.sha256}  ${r.file}  (${r.kind}, ${r.bytes} bytes)`);
    console.log(`wrote ${results.length} ZIPs and SHA256SUMS.txt to ${out}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(1); }
