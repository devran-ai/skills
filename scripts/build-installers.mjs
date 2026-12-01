#!/usr/bin/env node
// Builds the install packages from one commit: per plugin <name>-install/ and <name>-install.zip, the combined
// devran-install/ and devran-install.zip, a skills/ folder for claude.ai uploads, a start-here README.txt and
// SHA256SUMS.txt for the install ZIPs. The plugin and skill ZIPs inside are the ones build-dist produced.
// Usage: node scripts/build-installers.mjs [--commit <rev>] [--repo <dir>] [--dist <dir>] [--out <dir>] [--only <a,b>]
//   --dist  the folder build-dist wrote (the release workflow and CI pass it, so the ZIPs inside the packages are
//           byte-identical to the released ones). Without --dist the ZIPs are built from the commit into a temp
//           folder first, so this one command builds everything.
//   --out   default dist-install; must be empty or hold only earlier output of this script.
//   --only  comma-separated plugin names: a standalone build with one package per named plugin and nothing about
//           the other plugins or the combined package in the texts (no combined package, no skills/ folder, no
//           start-here README). Not what a release builds: its bytes differ from the released packages.
// Same commit and same ZIPs give the same bytes (timestamps are the commit's committer date, entries are sorted).
// Exit: 0 built, 1 build or git error, 2 usage error.
import './lib/require-node.mjs';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildFromTree } from './lib/build.mjs';
import { UsageError, extractTar, git, parseArgs } from './lib/common.mjs';
import { buildPackages, writeInstallerOutput } from './lib/installers.mjs';

function main() {
  const args = parseArgs(process.argv.slice(2), {
    commit: { default: 'HEAD' }, repo: { default: '.' }, dist: { default: null }, out: { default: 'dist-install' }, only: { default: null },
  });
  const repo = resolve(args.repo);
  const sha = git(repo, ['rev-parse', '--verify', `${args.commit}^{commit}`]).stdout.trim();
  const mtime = new Date(Number(git(repo, ['show', '-s', '--format=%ct', sha]).stdout.trim()) * 1000);
  const tmp = mkdtempSync(join(tmpdir(), 'devran-installers-'));
  try {
    const tarFile = join(tmp, 'export.tar');
    git(repo, ['archive', '--format=tar', '-o', tarFile, sha, 'plugins/', 'installers/']);
    const tree = join(tmp, 'tree');
    extractTar(tarFile, tree);
    let dist = args.dist ? resolve(args.dist) : null;
    if (!dist) { dist = join(tmp, 'dist'); buildFromTree(tree, dist, { mtime }); }
    const readDist = (name) => {
      const p = join(dist, name);
      if (!existsSync(p)) throw new Error(`${name} is not in ${dist}: run scripts/build-dist.mjs for the same commit first`);
      return readFileSync(p);
    };
    const results = writeInstallerOutput(resolve(args.out), buildPackages(tree, readDist, { only: args.only ? args.only.split(',').map((n) => n.trim()).filter(Boolean) : null }), { mtime });
    console.log(`commit ${sha}`);
    console.log(`timestamp ${mtime.toISOString()}`);
    for (const r of results) console.log(`${r.sha256}  ${r.file}  (${r.bytes} bytes)`);
    console.log(args.only ? `wrote ${results.length} standalone install ZIPs and their folders to ${resolve(args.out)}` : `wrote ${results.length} install ZIPs, their folders and skills/ to ${resolve(args.out)}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(e instanceof UsageError ? 2 : 1); }
