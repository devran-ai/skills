#!/usr/bin/env node
// Install parity: installs plugins from a local catalog into an EMPTY CLAUDE_CONFIG_DIR and
// compares the installed trees with the built ZIPs. Never touches the real ~/.claude.
// Usage: CLAUDE_BIN=<claude> node scripts/check-install-parity.mjs --dist <dir> --repo <path> --sha <40-char> [--plugin <name>]... [--keep]
// Only `plugin validate`, `plugin marketplace add`, `plugin install` and `plugin list` run (no model calls),
// plus `--version`, all with the empty temp CLAUDE_CONFIG_DIR.
// Any install-stage failure is FAIL. Only the post-install load check can be UNCHECKED, and only for a
// declared dependency from another marketplace (see decidePlugin in lib/parity.mjs).
import './lib/require-node.mjs';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MARKETPLACE_NAME, UPLOAD_CAPABLE_SKILLS, discover, git, parseArgs, parseFrontmatter, run } from './lib/common.mjs';
import { extractZip } from './lib/zip.mjs';
import {
  ALLOWED_DIFFERENCES, buildCatalog, checkRecordSha, compareProblem, compareTrees, decidePlugin, exitCodeFor, installedRecord,
  parsePluginList, realConfigHashes, skillZipFor,
} from './lib/parity.mjs';

const CLAUDE_BIN = process.env.CLAUDE_BIN || 'claude';
const tail = (s, n = 2500) => (s.length > n ? `...${s.slice(-n)}` : s).trim();

function claude(args, env, cwd, timeout) {
  const r = run(CLAUDE_BIN, args, { env, cwd, timeout });
  const out = `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
  return { ...r, out };
}

function main() {
  const args = parseArgs(process.argv.slice(2), {
    dist: { default: null }, repo: { default: null }, sha: { default: null }, plugin: { multi: true }, keep: { flag: true }, tmp: { default: null },
  });
  if (!args.dist || !args.repo || !/^[0-9a-f]{40}$/.test(args.sha ?? '')) {
    throw new Error('usage: check-install-parity.mjs --dist <dir> --repo <path> --sha <40-char> [--plugin <name>]... [--keep]');
  }
  const dist = resolve(args.dist);
  const repo = resolve(args.repo);
  const base = mkdtempSync(join(args.tmp ? resolve(args.tmp) : tmpdir(), 'devran-parity-'));
  const config = join(base, 'config');
  mkdirSync(config);
  const env = { CLAUDE_CONFIG_DIR: config };
  const runFailures = [];
  const decisions = [];
  const say = (s) => console.log(s);

  const before = realConfigHashes();
  say(`real user config hashes before: ${JSON.stringify(before)}`);
  const ver = claude(['--version'], env, base, 30_000);
  if (ver.status !== 0) {
    rmSync(base, { recursive: true, force: true });
    console.log(`FAIL ${CLAUDE_BIN} --version exited ${ver.status}${ver.timedOut ? ' (timed out)' : ''}: ${tail(ver.out)}`);
    throw new Error(`${CLAUDE_BIN} --version failed (exit ${ver.status})`);
  }
  say(`claude: ${CLAUDE_BIN} (${ver.out.trim()})`);
  say(`allowed differences (excluded from comparison): ${ALLOWED_DIFFERENCES.join(', ')}`);

  try {
    // 1. Throwaway clone of the repo; tags <plugin>--v<version> point at --sha inside the clone only.
    const clone = join(base, 'clone');
    git(repo, ['clone', '--quiet', '--no-hardlinks', repo, clone]);
    if (run('git', ['-C', clone, 'cat-file', '-e', `${args.sha}^{commit}`]).status !== 0) {
      git(clone, ['fetch', '--quiet', repo, args.sha]);
    }
    const exportDir = join(base, 'export');
    mkdirSync(exportDir);
    git(clone, ['archive', '--format=tar', '-o', join(base, 'export.tar'), args.sha, 'plugins/']);
    const x = run('tar', ['-xf', join(base, 'export.tar'), '-C', exportDir]);
    if (x.status !== 0) throw new Error(`tar extract failed: ${x.stderr}`);
    const { plugins: allPlugins } = discover(exportDir);
    const wanted = args.plugin.length ? args.plugin : allPlugins.map((p) => p.name);
    const plugins = wanted.map((n) => {
      const p = allPlugins.find((x2) => x2.name === n);
      if (!p) throw new Error(`plugin ${n} not found in ${args.sha}`);
      return p;
    });
    if (!plugins.length) throw new Error('no plugins discovered or selected: nothing to check');
    for (const p of plugins) {
      git(clone, ['-c', 'user.name=parity', '-c', 'user.email=parity@example.invalid', 'tag', '-a', '-m', `${p.name} ${p.version}`, `${p.name}--v${p.version}`, args.sha]);
    }

    // 2. Catalog.
    const catalogDir = join(base, 'catalog');
    mkdirSync(join(catalogDir, '.claude-plugin'), { recursive: true });
    const catalog = buildCatalog({
      repoUrl: pathToFileURL(clone).href, sha: args.sha,
      plugins: plugins.map((p) => ({ name: p.name, version: p.version, dependencies: p.manifest.dependencies })),
    });
    writeFileSync(join(catalogDir, '.claude-plugin', 'marketplace.json'), JSON.stringify(catalog, null, 2) + '\n');
    if (readdirSync(config).length) throw new Error('config dir is not empty');

    const v = claude(['plugin', 'validate', catalogDir], env, base, 60_000);
    say(`claude plugin validate <catalog>: exit ${v.status}`);
    if (v.status !== 0) { say(tail(v.out)); throw new Error('catalog failed validation'); }
    const add = claude(['plugin', 'marketplace', 'add', catalogDir], env, base, 120_000);
    say(`claude plugin marketplace add <catalog>: exit ${add.status}`);
    if (add.status !== 0) { say(tail(add.out)); throw new Error('marketplace add failed'); }

    // 3. Install each plugin and collect parity problems (no verdict yet).
    const unzipped = join(base, 'unzipped');
    const staged = [];
    for (const p of plugins) {
      const inst = claude(['plugin', 'install', `${p.name}@${MARKETPLACE_NAME}`], env, base, 180_000);
      say(`claude plugin install ${p.name}@${MARKETPLACE_NAME}: exit ${inst.status}`);
      const problems = [];
      if (inst.status === 0) {
        const record = installedRecord(JSON.parse(readFileSync(join(config, 'plugins', 'installed_plugins.json'), 'utf8')), p.name);
        const shaError = checkRecordSha(record, args.sha);
        if (shaError) problems.push(shaError);
        const installed = join(config, 'plugins', 'cache', MARKETPLACE_NAME, p.name, p.version);
        if (!existsSync(installed)) problems.push(`installed dir missing: ${installed}`);
        if (record && resolve(record.installPath) !== resolve(installed)) problems.push(`installPath ${record.installPath} differs from expected cache path`);
        const zipName = `${p.name}-${p.version}.zip`;
        if (!existsSync(join(dist, zipName))) problems.push(`missing ${zipName} in dist`);
        else if (existsSync(installed)) {
          const dest = join(unzipped, p.name);
          extractZip(readFileSync(join(dist, zipName)), dest);
          const cmp = compareTrees(join(dest, p.name), installed);
          say(`  ${p.name}: plugin ZIP vs installed (excluded: ${cmp.excluded.join(', ') || 'none'}): ${cmp.status}`);
          const pr = compareProblem('plugin ZIP vs installed tree', cmp);
          if (pr) problems.push(pr);
          for (const s of UPLOAD_CAPABLE_SKILLS) {
            const inTree = join(installed, 'skills', s);
            if (!existsSync(inTree)) continue;
            const fm = existsSync(join(inTree, 'SKILL.md')) ? parseFrontmatter(readFileSync(join(inTree, 'SKILL.md'), 'utf8')) : { version: null };
            if (!fm.version) { problems.push(`installed skills/${s}/SKILL.md has no metadata.version`); continue; }
            const zip = skillZipFor(s, fm.version);
            if (!existsSync(join(dist, zip))) { problems.push(`missing skill ZIP ${zip} in dist`); continue; }
            const sdest = join(unzipped, `skill-${s}`);
            extractZip(readFileSync(join(dist, zip)), sdest);
            const scmp = compareTrees(join(sdest, s), inTree);
            say(`  ${p.name}: skill ZIP ${zip} vs installed skills/${s} (excluded: ${scmp.excluded.join(', ') || 'none'}): ${scmp.status}`);
            const spr = compareProblem(`skill ZIP ${zip} vs installed skills/${s}`, scmp);
            if (spr) problems.push(spr);
          }
        }
        if (record) say(`  ${p.name}: installed_plugins.json gitCommitSha: ${record.gitCommitSha}`);
      }
      staged.push({ plugin: p, install: { status: inst.status, out: tail(inst.out) }, problems });
    }

    // 4. Load status after install, then one decision per plugin.
    const list = claude(['plugin', 'list'], env, base, 60_000);
    say(`claude plugin list: exit ${list.status}\n${tail(list.out, 3000)}`);
    const entries = parsePluginList(list.out);
    for (const s of staged) {
      const d = decidePlugin({
        manifest: s.plugin.manifest, install: s.install, problems: s.problems,
        listEntry: entries.find((e) => e.id === `${s.plugin.name}@${MARKETPLACE_NAME}`),
      });
      decisions.push({ name: s.plugin.name, ...d });
      const label = `${s.plugin.name}@${MARKETPLACE_NAME} ${s.plugin.version}`;
      if (d.status === 'FAIL') say(`FAIL ${label}:\n    ${d.messages.join('\n    ')}`);
      else {
        say(`PASS ${label}`);
        if (d.loadUnchecked) say(`UNCHECKED ${label} load: installed files match, but the plugin does not load without an external dependency. ${d.messages.join(' ')}`);
      }
    }
  } catch (e) {
    say(`FAIL parity run aborted: ${e.message}`);
    runFailures.push('(run)');
  } finally {
    const after = realConfigHashes();
    say(`real user config hashes after:  ${JSON.stringify(after)}`);
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      say('FAIL real user config changed during the run');
      runFailures.push('(real user config)');
    } else {
      say('PASS real user config unchanged');
    }
    if (args.keep) say(`kept work dir: ${base}`);
    else rmSync(base, { recursive: true, force: true });
  }
  const names = (f) => decisions.filter(f).map((d) => d.name).join(', ');
  say(`\nsummary: PASS [${names((d) => d.status === 'PASS')}]  UNCHECKED load (external dependency) [${names((d) => d.loadUnchecked)}]  FAIL [${[names((d) => d.status === 'FAIL'), ...runFailures].filter(Boolean).join(', ')}]`);
  process.exitCode = runFailures.length ? 1 : exitCodeFor(decisions);
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
