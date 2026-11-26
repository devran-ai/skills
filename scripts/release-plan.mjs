#!/usr/bin/env node
// Plans the release of one plugin tag: parses the tag, checks it against the files at the commit, lists the
// release assets and writes the release notes from the plugin's CHANGELOG section.
// Usage: node scripts/release-plan.mjs --tag <plugin>--v<version>[-test.<n>] [--repo <dir>] [--commit <rev>]
//          [--notes <file>] [--github-output <file>]
//   --commit defaults to refs/tags/<tag>. Files are read from that commit, never from the working tree.
//   --notes writes the release notes (CHANGELOG section; test tags start with a "Test release, do not publish" line).
//   --github-output appends key=value lines (plugin, version, is_test, sha, title, assets, install_package, checksums_file) for a
//   GitHub Actions step. The JSON plan is always printed to stdout.
// Exit: 0 planned, 1 a release check failed (unknown plugin, version differs from plugin.json, no CHANGELOG
//   section for the version, git error), 2 usage error (unknown argument, missing value, malformed tag).
import './lib/require-node.mjs';
import { appendFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { UsageError, parseArgs } from './lib/common.mjs';
import { planRelease } from './lib/release.mjs';

function main() {
  const args = parseArgs(process.argv.slice(2), {
    tag: { default: null }, repo: { default: '.' }, commit: { default: null }, notes: { default: null }, 'github-output': { default: null },
  });
  if (!args.tag) throw new UsageError('usage: release-plan.mjs --tag <plugin>--v<version>[-test.<n>] [--repo <dir>] [--commit <rev>] [--notes <file>] [--github-output <file>]');
  const plan = planRelease({ repo: resolve(args.repo), tag: args.tag, commit: args.commit ?? undefined });
  const { notes, ...publicPlan } = plan;
  if (args.notes) writeFileSync(resolve(args.notes), notes);
  if (args['github-output']) {
    const lines = [
      `plugin=${plan.plugin}`, `version=${plan.version}`, `is_test=${plan.is_test}`, `sha=${plan.sha}`,
      `title=${plan.title}`, `assets=${plan.assets.join(' ')}`, `install_package=${plan.install_package}`, `checksums_file=${plan.checksums_file}`,
    ];
    appendFileSync(resolve(args['github-output']), `${lines.join('\n')}\n`);
  }
  console.log(JSON.stringify(publicPlan, null, 2));
}

try {
  main();
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exit(e instanceof UsageError ? 2 : 1);
}
