#!/usr/bin/env node
// Install parity: installs plugins from a local catalog into an EMPTY CLAUDE_CONFIG_DIR and
// compares the installed trees with the built ZIPs. Never touches the real ~/.claude.
// Usage: CLAUDE_BIN=<claude> node scripts/check-install-parity.mjs --dist <dir> --repo <path> --sha <40-char> [--plugin <name>]... [--keep]
// Only `plugin validate`, `plugin marketplace add`, `plugin install` and `plugin list` are run (no model calls).
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MARKETPLACE_NAME, UPLOAD_CAPABLE_SKILLS, discover, git, parseArgs, run } from './lib/common.mjs';
import { extractZip } from './lib/zip.mjs';
import {
  ALLOWED_DIFFERENCES, buildCatalog, checkRecordSha, compareTrees, installedRecord, isDependencyFailure, loadOutcome, parsePluginList, realConfigHashes,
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
  const failures = [];
  const unchecked = [];
  const unloaded = [];
  const passes = [];
  const lines = [];
  const say = (s) => { console.log(s); lines.push(s); };

  const before = realConfigHashes(homedir());
  say(`real user config hashes before: ${JSON.stringify(before)}`);
  say(`claude: ${CLAUDE_BIN} (${claude(['--version'], undefined, base, 30_000).out.trim()})`);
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
    const config = join(base, 'config');
    mkdirSync(config);
    if (readdirSync(config).length) throw new Error('config dir is not empty');
    const env = { CLAUDE_CONFIG_DIR: config };

    const v = claude(['plugin', 'validate', catalogDir], env, base, 60_000);
    say(`claude plugin validate <catalog>: exit ${v.status}`);
    if (v.status !== 0) { say(tail(v.out)); throw new Error('catalog failed validation'); }

    const add = claude(['plugin', 'marketplace', 'add', catalogDir], env, base, 120_000);
    say(`claude plugin marketplace add <catalog>: exit ${add.status}`);
    if (add.status !== 0) { say(tail(add.out)); throw new Error('marketplace add failed'); }

    // 3. Install and compare each plugin.
    const skillZips = readdirSync(dist).filter((n) => /-v[^/]*-lts\.zip$/.test(n));
    const unzipped = join(base, 'unzipped');
    for (const p of plugins) {
      const label = `${p.name}@${MARKETPLACE_NAME} ${p.version}`;
      const inst = claude(['plugin', 'install', `${p.name}@${MARKETPLACE_NAME}`], env, base, 180_000);
      say(`claude plugin install ${p.name}@${MARKETPLACE_NAME}: exit ${inst.status}`);
      if (inst.status !== 0) {
        const depNames = (p.manifest.dependencies ?? []).map((d) => d.name);
        if (depNames.length && isDependencyFailure(inst.out, depNames)) {
          say(`UNCHECKED ${label}: install failed on a cross-marketplace dependency. Exact output:\n${tail(inst.out)}`);
          unchecked.push(p.name);
        } else {
          say(`FAIL ${label}: install failed. Output:\n${tail(inst.out)}`);
          failures.push(p.name);
        }
        continue;
      }
      const problems = [];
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
        say(`  plugin ZIP vs installed (excluded: ${cmp.excluded.join(', ') || 'none'}): ${cmp.status}`);
        if (cmp.status !== 'same') problems.push(`plugin ZIP differs from installed tree:\n${cmp.diff}`);
        for (const s of UPLOAD_CAPABLE_SKILLS) {
          const inTree = join(installed, 'skills', s);
          if (!existsSync(inTree)) continue;
          const zip = skillZips.find((n) => n.startsWith(`${s}-v`));
          if (!zip) { problems.push(`no skill ZIP for ${s} in dist`); continue; }
          const sdest = join(unzipped, `skill-${s}`);
          extractZip(readFileSync(join(dist, zip)), sdest);
          const scmp = compareTrees(join(sdest, s), inTree);
          say(`  skill ZIP ${zip} vs installed skills/${s} (excluded: ${scmp.excluded.join(', ') || 'none'}): ${scmp.status}`);
          if (scmp.status !== 'same') problems.push(`skill ZIP ${zip} differs from installed skills/${s}:\n${scmp.diff}`);
        }
      }
      if (record) say(`  installed_plugins.json gitCommitSha: ${record.gitCommitSha}`);
      if (problems.length) {
        say(`FAIL ${label}:\n    ${problems.join('\n    ')}`);
        failures.push(p.name);
      } else {
        say(`PASS ${label}`);
        passes.push(p.name);
      }
    }
    // 4. Load status after install. A plugin that installs but cannot load only because its
    //    cross-marketplace dependency is absent is UNCHECKED (load), not a parity failure.
    const list = claude(['plugin', 'list'], env, base, 60_000);
    say(`claude plugin list: exit ${list.status}\n${tail(list.out, 3000)}`);
    const entries = parsePluginList(list.out);
    for (const p of plugins) {
      if (failures.includes(p.name) || unchecked.includes(p.name)) continue;
      const entry = entries.find((e) => e.id === `${p.name}@${MARKETPLACE_NAME}`);
      const outcome = loadOutcome(entry, (p.manifest.dependencies ?? []).map((d) => d.name));
      if (outcome === 'loaded') continue;
      if (outcome === 'dependency') {
        say(`UNCHECKED ${p.name}@${MARKETPLACE_NAME} load: installed files match, but the plugin does not load without its cross-marketplace dependency. Exact output: ${entry.status} ${entry.error}`);
        unloaded.push(p.name);
      } else {
        say(`FAIL ${p.name}@${MARKETPLACE_NAME} load status: ${entry ? `${entry.status} ${entry.error ?? ''}` : 'not listed'}`);
        failures.push(p.name);
        passes.splice(passes.indexOf(p.name), 1);
      }
    }
  } catch (e) {
    say(`FAIL parity run aborted: ${e.message}`);
    failures.push('(run)');
  } finally {
    const after = realConfigHashes(homedir());
    say(`real user config hashes after:  ${JSON.stringify(after)}`);
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      say('FAIL real user config changed during the run');
      failures.push('(real user config)');
    } else {
      say('PASS real user config unchanged');
    }
    if (args.keep) say(`kept work dir: ${base}`);
    else rmSync(base, { recursive: true, force: true });
  }
  say(`\nsummary: PASS [${passes.join(', ')}]  UNCHECKED install [${unchecked.join(', ')}]  UNCHECKED load (dependency) [${unloaded.join(', ')}]  FAIL [${failures.join(', ')}]`);
  process.exitCode = failures.length ? 1 : 0;
}

try { main(); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
