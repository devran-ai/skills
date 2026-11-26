#!/usr/bin/env node
// Checks the plugin tree and marketplace catalog at a commit, and the built ZIPs in dist. Exits non-zero on any FAIL.
// Usage: node scripts/check-packages.mjs [--dist <dir>] [--commit <rev>] [--repo <dir>] [--tree <dir>] [--installers <dir>]
//   --installers <dir> also checks the install packages that scripts/build-installers.mjs wrote there (install-* rules),
//   against the ZIPs in --dist and the sources under installers/ at the commit or in --tree.
//   --tree <dir> checks a directory that contains plugins/ (and .claude-plugin/marketplace.json) instead of
//   exporting a commit. --tree together with --commit is a usage error (exit 2): the two name different sources.
//   --expect-fail <rule-id> (repeatable) lists a rule that is known to FAIL. Its FAIL is reported as
//   EXPECTED FAIL and does not fail the run; if the rule does not FAIL, the run fails so the flag is removed.
//   Any other FAIL still exits 1. An unknown rule id exits 2.
// Env: PRIVACY_TERMS_FILE = one term per line (# comments); "re:<regex>" lines are case-sensitive regular
//   expressions, other lines literal case-insensitive terms; unset = UNCHECKED; an invalid regex exits 2.
import './lib/require-node.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { extractTar, git, parseArgs, run } from './lib/common.mjs';
import { CATALOG_PATH, EXPECTED_FAIL, RULE_IDS, UsageError, applyExpectedFailures, runAllRules } from './lib/checks.mjs';
import { runInstallerRules } from './lib/installer-checks.mjs';

function exportCommit(repo, rev, tmp) {
  const sha = git(repo, ['rev-parse', '--verify', `${rev}^{commit}`]).stdout.trim();
  const tarFile = join(tmp, 'export.tar');
  // The catalog is exported only when the commit has it; its absence is a FAIL of the catalog rule, not a git error.
  const hasCatalog = run('git', ['-C', repo, 'cat-file', '-e', `${sha}:${CATALOG_PATH}`]).status === 0;
  const hasInstallers = run('git', ['-C', repo, 'cat-file', '-e', `${sha}:installers`]).status === 0;
  git(repo, ['archive', '--format=tar', '-o', tarFile, sha, 'plugins/', ...(hasCatalog ? [CATALOG_PATH] : []), ...(hasInstallers ? ['installers/'] : [])]);
  const dir = join(tmp, 'tree');
  extractTar(tarFile, dir);
  return { dir, sha };
}

function main() {
  const args = parseArgs(process.argv.slice(2), {
    dist: { default: 'dist' }, commit: { default: null }, repo: { default: '.' }, tree: { default: null }, installers: { default: null },
    'expect-fail': { multi: true },
  });
  const unknown = args['expect-fail'].filter((id) => !RULE_IDS.includes(id));
  if (unknown.length) throw new UsageError(`unknown rule for --expect-fail: ${unknown.join(', ')} (known rules: ${RULE_IDS.join(', ')})`);
  if (args.tree && args.commit !== null) throw new UsageError('--tree and --commit cannot be combined: --tree checks a directory, --commit exports a commit');
  const tmp = mkdtempSync(join(tmpdir(), 'devran-check-'));
  try {
    let treeRoot = args.tree ? resolve(args.tree) : null;
    let label = `tree ${treeRoot}`;
    if (!treeRoot) {
      const ex = exportCommit(resolve(args.repo), args.commit ?? 'HEAD', tmp);
      treeRoot = ex.dir;
      label = `commit ${ex.sha}`;
    }
    const distDir = resolve(args.dist);
    console.log(`checking ${label}; dist ${distDir}`);
    const all = runAllRules({ treeRoot, distDir, env: process.env, repo: resolve(args.repo) });
    if (args.installers) all.push(...runInstallerRules({ treeRoot, distDir, installDir: resolve(args.installers) }));
    const { results, problems } = applyExpectedFailures(all, args['expect-fail']);
    for (const r of results) {
      console.log(`${r.status.padEnd(EXPECTED_FAIL.length)} ${r.id}: ${r.title}`);
      if (r.note) console.log(`          ${r.note}`);
      for (const d of r.details) console.log(`          - ${d}`);
    }
    const fails = results.filter((r) => r.status === 'FAIL').map((r) => r.id);
    const expected = results.filter((r) => r.status === EXPECTED_FAIL).map((r) => r.id);
    const unchecked = results.filter((r) => r.status === 'UNCHECKED').map((r) => r.id);
    for (const p of problems) console.log(`ERROR     ${p}`);
    const pass = results.length - fails.length - expected.length - unchecked.length;
    console.log(`\nsummary: ${pass} PASS, ${fails.length} FAIL${fails.length ? ` (${fails.join(', ')})` : ''}, ${expected.length} EXPECTED FAIL${expected.length ? ` (${expected.join(', ')})` : ''}, ${unchecked.length} UNCHECKED${unchecked.length ? ` (${unchecked.join(', ')})` : ''}`);
    process.exitCode = fails.length || problems.length ? 1 : 0;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
