#!/usr/bin/env node
// Installs every plugin from a local catalog into the DEFAULT Claude config dir and measures the absolute
// length of every path under <config>/plugins, for the Windows path budget (docs/ci.md).
// Usage: CLAUDE_BIN=<claude> node scripts/measure-install-paths.mjs --repo <path> --sha <40-char> [--plugin <name>]... [--tmp <dir>]
//        node scripts/measure-install-paths.mjs --measure-only --root <plugins dir> [--user-length <n>]
// The config dir is $CLAUDE_CONFIG_DIR when set, else ~/.claude. The script refuses to install into a non-empty
// <config>/plugins, so it cannot disturb a real setup: run it on a throwaway runner or with a temp CLAUDE_CONFIG_DIR.
// Only `marketplace add` and `plugin install` run (no model calls).
// Exit: 0 within budget; 1 over budget, a failed `marketplace add` or `plugin install`, or an installed plugin with no
// cache/<marketplace>/<plugin> group; 2 usage/input error.
import './lib/require-node.mjs';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MARKETPLACE_NAME, UsageError, discover, extractTar, git, parseArgs, run, tagPlugin, walkFiles } from './lib/common.mjs';
import { buildCatalog, realConfigDir } from './lib/parity.mjs';
import { estimateMarketplaceClone, formatSummary, installedGroup, judge, measureTree, missingInstalledGroups } from './lib/pathmeasure.mjs';

const CLAUDE_BIN = process.env.CLAUDE_BIN || 'claude';

/** The claude CLI failed to add the catalog: a measurement failure (exit 1), not bad input (exit 2). */
class InstallError extends Error {}
const tail = (s, n = 2000) => (s.length > n ? `...${s.slice(-n)}` : s).trim();

function claude(args, cwd, timeout) {
  const r = run(CLAUDE_BIN, args, { cwd, timeout });
  return { ...r, out: `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '') };
}

/** Throwaway clone + tags + catalog, then marketplace add and plugin install into the caller's config dir. */
function install(args, pluginsDir) {
  const repo = resolve(args.repo);
  const base = mkdtempSync(join(args.tmp ? resolve(args.tmp) : tmpdir(), 'devran-paths-'));
  const failures = [];
  let plugins = [];
  let clonePaths = [];
  try {
    const clone = join(base, 'clone');
    git(repo, ['clone', '--quiet', '--no-hardlinks', '--no-tags', repo, clone]); // no tags: the release tag under test must not collide with the clone tag
    if (run('git', ['-C', clone, 'cat-file', '-e', `${args.sha}^{commit}`]).status !== 0) git(clone, ['fetch', '--quiet', repo, args.sha]);
    const exportDir = join(base, 'export');
    mkdirSync(exportDir);
    git(clone, ['archive', '--format=tar', '-o', join(base, 'export.tar'), args.sha, 'plugins/']);
    extractTar(join(base, 'export.tar'), exportDir);
    const { plugins: all } = discover(exportDir);
    plugins = args.plugin.length ? args.plugin.map((n) => {
      const p = all.find((q) => q.name === n);
      if (!p) throw new Error(`plugin ${n} not found in ${args.sha}`);
      return p;
    }) : all;
    if (!plugins.length) throw new Error('no plugins discovered or selected: nothing to measure');
    clonePaths = plugins.flatMap((p) => walkFiles(p.path).files.map((f) => `plugins/${p.name}/${f}`));
    for (const p of plugins) {
      tagPlugin(clone, p, args.sha, 'paths');
    }
    const catalogDir = join(base, 'catalog');
    mkdirSync(join(catalogDir, '.claude-plugin'), { recursive: true });
    const catalog = buildCatalog({
      repoUrl: pathToFileURL(clone).href, sha: args.sha,
      plugins: plugins.map((p) => ({ name: p.name, version: p.version, dependencies: p.manifest.dependencies })),
    });
    writeFileSync(join(catalogDir, '.claude-plugin', 'marketplace.json'), JSON.stringify(catalog, null, 2) + '\n');
    const add = claude(['plugin', 'marketplace', 'add', catalogDir], base, 120_000);
    console.log(`claude plugin marketplace add <catalog>: exit ${add.status}`);
    if (add.status !== 0) { console.log(tail(add.out)); throw new InstallError('marketplace add failed'); }
    for (const p of plugins) {
      const inst = claude(['plugin', 'install', `${p.name}@${MARKETPLACE_NAME}`], base, 180_000);
      console.log(`claude plugin install ${p.name}@${MARKETPLACE_NAME}: exit ${inst.status}`);
      if (inst.status !== 0) { console.log(tail(inst.out)); failures.push(p.name); }
    }
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
  return { failures, clonePaths, installed: plugins.map((p) => p.name).filter((n) => !failures.includes(n)) };
}

function main() {
  const args = parseArgs(process.argv.slice(2), {
    repo: { default: null }, sha: { default: null }, plugin: { multi: true }, tmp: { default: null },
    'measure-only': { flag: true }, root: { default: null }, 'user-length': { default: null },
  });
  const configDir = realConfigDir();
  let root = args.root ? resolve(args.root) : join(configDir, 'plugins');
  let installFailures = [];
  let installed = [];
  let clonePaths = [];
  if (!args['measure-only']) {
    if (!args.repo || !/^[0-9a-f]{40}$/.test(args.sha ?? '')) {
      throw new UsageError('usage: measure-install-paths.mjs --repo <path> --sha <40-char> [--plugin <name>]... [--tmp <dir>]  |  --measure-only --root <dir>');
    }
    if (args.root) throw new UsageError('--root is only for --measure-only (the install target is the config dir)');
    // Installing into the default config dir is only allowed on a throwaway CI runner; locally it would change ~/.claude.
    if (!process.env.CLAUDE_CONFIG_DIR && process.env.GITHUB_ACTIONS !== 'true') {
      throw new Error('refusing to install into the default config dir outside GitHub Actions; set CLAUDE_CONFIG_DIR to an empty temp dir');
    }
    if (existsSync(root) && readdirSync(root).length) throw new Error(`refusing to install into a non-empty plugins dir: ${root}`);
    console.log(`config dir: ${configDir} (CLAUDE_CONFIG_DIR ${process.env.CLAUDE_CONFIG_DIR ? 'set' : 'not set, default home'})`);
    ({ failures: installFailures, clonePaths, installed } = install(args, root));
  }
  // After an install attempt the plugins dir may be missing or empty; that is a FAIL (exit 1) reported below, not an input error.
  const attempted = installFailures.length + installed.length > 0;
  if (!existsSync(root) && !attempted) throw new Error(`nothing to measure: ${root} does not exist`);
  // The normalised column only makes sense below the home directory (its user name is what gets stretched).
  const home = homedir();
  const underHome = root.startsWith(home + sep);
  const userLength = args['user-length'] !== null ? Number(args['user-length']) : underHome ? basename(home).length : null;
  if (userLength !== null && !Number.isInteger(userLength)) throw new Error('--user-length must be an integer');
  const groups = existsSync(root) ? measureTree(root) : [];
  if (!groups.length && !attempted) throw new Error(`nothing to measure: ${root} is empty`);
  if (clonePaths.length) groups.push(estimateMarketplaceClone(root, MARKETPLACE_NAME, clonePaths));
  const verdict = judge(groups, { userLength });
  const summary = formatSummary(verdict, { root, userLength });
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  for (const r of verdict.failures) {
    console.log(`FAIL ${r.group}: ${r.measured} chars (+${verdict.extra} normalised) + ${verdict.margin} margin reaches ${verdict.limit}: ${r.longest.rel}`);
  }
  for (const n of installFailures) console.log(`FAIL install of ${n}@${MARKETPLACE_NAME} did not succeed`);
  // An install that exited 0 must have left its files in cache/<marketplace>/<plugin>; otherwise nothing was measured for it.
  const unmeasured = missingInstalledGroups(groups, MARKETPLACE_NAME, installed);
  for (const n of unmeasured) console.log(`FAIL ${n}: installed, but no ${installedGroup(MARKETPLACE_NAME, n)} group under ${root}; nothing was measured for it`);
  const bad = verdict.failures.length + installFailures.length + unmeasured.length;
  console.log(bad ? `\nsummary: FAIL (${bad})` : `\nsummary: PASS, longest path ${Math.max(...verdict.rows.map((r) => r.measured))} chars`);
  process.exitCode = bad ? 1 : 0;
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(e instanceof InstallError ? 1 : 2); }
