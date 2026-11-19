// Helpers for the install-parity check. The comparator and the catalog/record
// helpers are pure enough to unit-test without installing anything.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARKETPLACE_NAME, run } from './common.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const MANIFEST_SCRIPT = join(here, '..', 'manifest.mjs');

// Paths (relative to the compared root) the installer legitimately adds to every
// installed version dir. Anything else that differs is a failure. Printed on every run.
export const ALLOWED_DIFFERENCES = ['.in_use'];

/**
 * Compares two directory trees with scripts/manifest.mjs.
 * Returns { status: 'same' | 'different' | 'error', excluded: string[], diff: string }.
 * The exec bit is compared on macOS/Linux only (noMode = true skips it).
 */
export function compareTrees(expectedDir, actualDir, { allowed = ALLOWED_DIFFERENCES, noMode = process.platform === 'win32', timeout = 60_000 } = {}) {
  for (const d of [expectedDir, actualDir]) {
    if (!existsSync(d)) return { status: 'error', excluded: [], diff: `directory not found: ${d}` };
  }
  const args = [MANIFEST_SCRIPT, '--compare', expectedDir, actualDir];
  for (const a of allowed) args.push('--exclude', a);
  if (noMode) args.push('--no-mode');
  const r = run(process.execPath, args, { timeout });
  const excluded = [...new Set(r.stderr.split('\n').filter((l) => l.startsWith('excluded: ')).map((l) => l.slice('excluded: '.length)))].sort();
  if (r.status === 0) return { status: 'same', excluded, diff: '' };
  // manifest.mjs exits 1 both for "different" and for an uncaught exception; only a diff header means different.
  if (r.status === 1 && r.stdout.startsWith('--- ')) return { status: 'different', excluded, diff: r.stdout.trim() };
  return { status: 'error', excluded, diff: `${r.stdout}${r.stderr}`.trim() };
}

export function sha256File(path) {
  return existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : 'absent';
}

/** Hashes of the real user's plugin state files; must be unchanged by the whole run. */
export function realConfigHashes(home) {
  const dir = join(home, '.claude', 'plugins');
  return {
    'installed_plugins.json': sha256File(join(dir, 'installed_plugins.json')),
    'known_marketplaces.json': sha256File(join(dir, 'known_marketplaces.json')),
  };
}

/** Marketplace catalog: git-subdir sources pinned by sha (and tag ref), no version field. */
export function buildCatalog({ repoUrl, sha, plugins }) {
  const allowCross = [...new Set(plugins.flatMap((p) => (p.dependencies ?? []).map((d) => d.marketplace).filter(Boolean)))].sort();
  const catalog = {
    name: MARKETPLACE_NAME,
    owner: { name: 'Devran' },
    metadata: { description: 'Local parity-check catalog' },
    ...(allowCross.length ? { allowCrossMarketplaceDependenciesOn: allowCross } : {}),
    plugins: plugins.map((p) => ({
      name: p.name,
      source: { source: 'git-subdir', url: repoUrl, path: `plugins/${p.name}`, ref: `${p.name}--v${p.version}`, sha },
      description: p.description ?? p.name,
    })),
  };
  return catalog;
}

/** Looks up the installed_plugins.json record for plugin@marketplace (first entry). */
export function installedRecord(installedJson, plugin, marketplace = MARKETPLACE_NAME) {
  const list = installedJson?.plugins?.[`${plugin}@${marketplace}`];
  return Array.isArray(list) && list.length ? list[0] : null;
}

/** Returns an error string when the record does not pin the expected sha, else null. */
export function checkRecordSha(record, sha) {
  if (!record) return 'no installed_plugins.json record';
  if (record.gitCommitSha !== sha) return `gitCommitSha ${record.gitCommitSha ?? '(missing)'} != ${sha}`;
  return null;
}

/** True when an install failure is about the cross-marketplace dependency (UNCHECKED, not FAIL). */
export function isDependencyFailure(output, dependencyNames) {
  const text = output.toLowerCase();
  return dependencyNames.some((n) => text.includes(n.toLowerCase())) || /dependenc/.test(text);
}

/**
 * Parses `claude plugin list` output (ANSI already stripped) into
 * [{ id, version, status, error }] where status is the text after "Status:".
 */
export function parsePluginList(text) {
  const out = [];
  let cur = null;
  for (const line of text.split('\n')) {
    const head = /^\s*❯\s+(\S+)\s*$/.exec(line);
    if (head) { cur = { id: head[1], version: null, status: null, error: null }; out.push(cur); continue; }
    if (!cur) continue;
    const m = /^\s+(Version|Status|Error):\s*(.*)$/.exec(line);
    if (m) cur[m[1].toLowerCase()] = m[2].trim();
  }
  return out;
}

/** 'loaded' | 'dependency' | 'failed' | 'unknown' for one parsed list entry. */
export function loadOutcome(entry, dependencyNames = []) {
  if (!entry) return 'unknown';
  if (/enabled/i.test(entry.status ?? '') && !/✘|fail/i.test(entry.status ?? '')) return 'loaded';
  if (/✘|fail/i.test(entry.status ?? '')) {
    return isDependencyFailure(entry.error ?? '', dependencyNames) ? 'dependency' : 'failed';
  }
  return 'unknown';
}
