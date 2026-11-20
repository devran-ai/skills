// Measures the real install paths of a Claude plugins dir (<config>/plugins) for the Windows path budget.
// Pure helpers: the CLI is scripts/measure-install-paths.mjs.
import { readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { WINDOWS_ASSUMED_USER_LENGTH, WINDOWS_PATH_LIMIT, WINDOWS_PATH_SAFETY_MARGIN } from './checks.mjs';

// One definition of the budget, shared with the check-packages path-budget rule.
export const PATH_LIMIT = WINDOWS_PATH_LIMIT;
export const PATH_MARGIN = WINDOWS_PATH_SAFETY_MARGIN;
/** The check-packages estimate assumes a 20-character Windows user name (WINDOWS_PATH_PREFIX_TEMPLATE). */
export const ASSUMED_USER_LENGTH = WINDOWS_ASSUMED_USER_LENGTH;

/**
 * Group of an entry below the plugins dir: "cache/<marketplace>/<plugin>" for installed plugins,
 * "marketplaces/<name>" for marketplace clones, otherwise the single top-level name. Returns null for the
 * bare container dirs "cache", "cache/<marketplace>" and "marketplaces": they belong to no group.
 */
export function groupOf(rel) {
  const seg = rel.split(sep).filter(Boolean);
  if (seg[0] === 'cache') return seg.length >= 3 ? seg.slice(0, 3).join('/') : null;
  if (seg[0] === 'marketplaces') return seg.length >= 2 ? seg.slice(0, 2).join('/') : null;
  return seg[0] ?? null;
}

/**
 * Walks `root` (files, directories and symlinks, not following links) and returns one record per group:
 * { group, entries, prefix, longest: { len, rel } }. `len` is the absolute path length of the longest entry,
 * `prefix` the length of the directory that holds the group's files plus the separator: for an installed plugin
 * `<root>/cache/<marketplace>/<plugin>/<version>/`, otherwise `<root>/<group>/`. Sorted by group name.
 */
export function measureTree(root) {
  const groups = new Map();
  for (const rel of readdirSync(root, { recursive: true })) {
    const abs = join(root, rel);
    const g = groupOf(rel);
    if (g === null) continue;
    const seg = rel.split(sep);
    const cur = groups.get(g) ?? { group: g, entries: 0, prefix: join(root, ...g.split('/')).length + 1, longest: { len: 0, rel: '' } };
    if (seg[0] === 'cache' && seg.length >= 4 && !cur.versioned) { cur.prefix = join(root, ...seg.slice(0, 4)).length + 1; cur.versioned = true; }
    cur.entries += 1;
    if (abs.length > cur.longest.len) cur.longest = { len: abs.length, rel: rel.split(sep).join('/') };
    groups.set(g, cur);
  }
  return [...groups.values()].map(({ versioned, ...g }) => g).sort((a, b) => a.group.localeCompare(b.group));
}

/**
 * Group record for the marketplace clone that `marketplace add <github repo>` makes under
 * <root>/marketplaces/<marketplace>/ (the whole repo, so plugin files sit at plugins/<plugin>/<rel>).
 * It cannot be measured from a directory catalog, so it is computed from the repo's file list.
 * `files` are repo-relative POSIX paths (e.g. "plugins/model-testing/README.md").
 */
export function estimateMarketplaceClone(root, marketplace, files) {
  const prefix = join(root, 'marketplaces', marketplace) + sep;
  let longest = { len: 0, rel: '' };
  for (const f of files) {
    const len = prefix.length + f.length; // separators are one character on every platform
    if (len > longest.len) longest = { len, rel: f };
  }
  return { group: `estimate: marketplaces/${marketplace} (GitHub clone, not installed here)`, entries: files.length, prefix: prefix.length, longest };
}

/** Group name of an installed plugin: "cache/<marketplace>/<plugin>". */
export const installedGroup = (marketplace, plugin) => `cache/${marketplace}/${plugin}`;

/** Names of the plugins that were meant to be installed but have no installed group in the measured tree. */
export function missingInstalledGroups(groups, marketplace, plugins) {
  const have = new Set(groups.map((g) => g.group));
  return plugins.filter((p) => !have.has(installedGroup(marketplace, p)));
}

/**
 * Budget verdict for measured groups. `measured` = absolute length + margin must stay below the limit.
 * `normalised` repeats that with the user name stretched to ASSUMED_USER_LENGTH characters (the runner
 * user is shorter than real users), only when `userLength` is given. A group over either bound is a failure.
 */
export function judge(groups, { limit = PATH_LIMIT, margin = PATH_MARGIN, userLength = null } = {}) {
  const extra = userLength === null ? 0 : Math.max(0, ASSUMED_USER_LENGTH - userLength);
  const rows = groups.map((g) => {
    const measured = g.longest.len;
    const normalised = measured + extra;
    return { ...g, measured, normalised, over: measured + margin >= limit, overNormalised: userLength !== null && normalised + margin >= limit };
  });
  return { rows, extra, limit, margin, failures: rows.filter((r) => r.over || r.overNormalised) };
}

/** Markdown table for the job summary. */
export function formatSummary({ rows, extra, limit, margin }, { root, userLength }) {
  const lines = [
    '### Windows install path budget',
    '',
    `Root: \`${root}\` (${root.length + 1} chars with the trailing separator). Limit ${limit}, margin ${margin}, so a path must be shorter than ${limit - margin}.`,
    userLength === null
      ? 'Normalised column: not computed (root is not under the home directory).'
      : `Normalised column: user name stretched from ${userLength} to ${ASSUMED_USER_LENGTH} characters (+${extra}).`,
    '',
    '| Group | Entries | Prefix to files | Longest path | Normalised | Verdict | Longest entry |',
    '|---|---:|---:|---:|---:|---|---|',
  ];
  for (const r of rows) {
    const verdict = r.over || r.overNormalised ? 'FAIL' : 'ok';
    lines.push(`| ${r.group} | ${r.entries} | ${r.prefix} | ${r.measured} | ${userLength === null ? 'n/a' : r.normalised} | ${verdict} | \`${r.longest.rel}\` |`);
  }
  return lines.join('\n') + '\n';
}
