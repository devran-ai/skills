// Helpers for the install-parity check. The comparator and the catalog/record
// helpers are pure enough to unit-test without installing anything.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARKETPLACE_NAME, parseFrontmatter, run, skillZipName } from './common.mjs';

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
  // In --compare mode manifest.mjs labels each message with the root it refers to ("excluded: <path> [<root>]").
  const labels = [` [${expectedDir}]`, ` [${actualDir}]`];
  const unlabel = (x) => { const l = labels.find((t) => x.endsWith(t)); return l ? x.slice(0, -l.length) : x; };
  const excluded = [...new Set(r.stderr.split('\n').filter((l) => l.startsWith('excluded: ')).map((l) => unlabel(l.slice('excluded: '.length))))].sort();
  if (r.status === 0) return { status: 'same', excluded, diff: '' };
  // manifest.mjs: exit 1 = trees differ, exit 2 = usage or input error. Anything else (signal, timeout) is an error too.
  if (r.status === 1) return { status: 'different', excluded, diff: r.stdout.trim() };
  return { status: 'error', excluded, diff: `exit ${r.status}${r.timedOut ? ' (timed out)' : ''}: ${r.stdout}${r.stderr}`.trim() };
}

export function sha256File(path) {
  return existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : 'missing';
}

/** Files of a Claude config dir that must be unchanged by the whole run. */
export const CONFIG_FILES = ['plugins/installed_plugins.json', 'plugins/known_marketplaces.json', 'settings.json'];

/** The caller's config dir: $CLAUDE_CONFIG_DIR when set, else ~/.claude. */
export function realConfigDir(env = process.env, home = homedir()) {
  return env.CLAUDE_CONFIG_DIR ? env.CLAUDE_CONFIG_DIR : join(home, '.claude');
}

/** Hashes of the caller's real plugin/settings state files ('missing' when a file does not exist). */
export function realConfigHashes(env = process.env, home = homedir()) {
  const dir = realConfigDir(env, home);
  return Object.fromEntries(CONFIG_FILES.map((f) => [f, existsSync(join(dir, f)) ? sha256File(join(dir, f)) : 'missing']));
}

/** Marketplace catalog: git-subdir sources pinned by sha (and tag ref), no version field. */
export function buildCatalog({ repoUrl, sha, plugins }) {
  const allowCross = [...new Set(plugins.flatMap((p) => (p.dependencies ?? []).map((d) => d.marketplace).filter((m) => m && m !== MARKETPLACE_NAME)))].sort();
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

/**
 * Parses `claude plugin list` output (ANSI already stripped) into
 * [{ id, version, status, error }] where status is the text after "Status:".
 */
export function parsePluginList(text) {
  const out = [];
  let cur = null;
  let last = null;
  for (const line of text.split('\n')) {
    const head = /^\s*❯\s+(\S+)\s*$/.exec(line);
    if (head) { cur = { id: head[1], version: null, status: null, error: null }; last = null; out.push(cur); continue; }
    if (!cur) continue;
    const m = /^\s+(Version|Status|Error):\s*(.*)$/.exec(line);
    if (m) {
      const key = m[1].toLowerCase();
      const val = m[2].trim();
      // A repeated Error: line is appended, never replaced, so no load error can be hidden.
      cur[key] = key === 'error' && cur.error !== null ? `${cur.error}\n${val}`.trim() : val;
      last = key;
      continue;
    }
    // Any non-empty line after Error: that is not a field header or a new plugin entry continues the
    // error text, indented or not. Conservative: extra indented lines (Note, Scope, ...) end up in it too.
    if (last === 'error' && line.trim()) cur.error = `${cur.error}\n${line.trim()}`.trim();
  }
  return out;
}

const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isInternalMarketplace = (m) => !m || m === MARKETPLACE_NAME;

/** Declared dependencies of a plugin.json as [{ name, marketplace, internal }]. */
export function declaredDependencies(manifest) {
  return (manifest?.dependencies ?? []).map((d) => (typeof d === 'string'
    ? { name: d, marketplace: null, internal: true }
    : { name: d.name, marketplace: d.marketplace ?? null, internal: isInternalMarketplace(d.marketplace) }));
}

/** True when text says that dependency "name@marketplace" (or bare "name") is not installed. */
export function namesMissingDependency(text, name, marketplace) {
  const id = marketplace ? `${name}@${marketplace}` : name;
  const quote = '["\'‘“]?';
  const unquote = '["\'’”]?';
  return new RegExp(`dependency\\s+${quote}${escapeRe(id)}${unquote}\\s+(is\\s+)?not\\s+installed`, 'i').test(text);
}

/** Error text left after removing every "dependency <dep> not installed" message of the given dependencies. */
function leftoverError(error, deps) {
  let rest = error;
  for (const d of deps) {
    const id = `${d.name}@${d.marketplace}`;
    rest = rest.replace(new RegExp(`dependency\\s+["'‘“]?${escapeRe(id)}["'’”]?\\s+(is\\s+)?not\\s+installed(\\s*[\u2014\u2013-]+\\s*run\\s+\\x60${escapeRe(`claude plugin install ${id}`)}\\x60(,?\\s*or\\s+check\\s+that\\s+its\\s+marketplace\\s+is\\s+added)?)?`, 'gi'), '');
  }
  // The installer's own hint, pinned to the declared dependency ("- run `claude plugin install <dep id>`, or check that its marketplace is added") belongs to the message. Only punctuation and whitespace may remain; any word means another error.
  return /[\p{L}\p{N}]/u.test(rest) ? rest.trim() : '';
}

/**
 * Classifies a plugin's load status from `claude plugin list`:
 * 'loaded' | 'unchecked-dependency' | 'fail'. Only a declared dependency from another
 * marketplace (not devran) reported as not installed is 'unchecked-dependency'; a missing
 * devran-internal dependency, an undeclared dependency or any other load error is 'fail'.
 */
export function classifyLoad(entry, manifest) {
  if (!entry) return { outcome: 'fail', reason: 'not listed by claude plugin list' };
  const status = entry.status ?? '';
  const failed = /✘|fail/i.test(status);
  // An enabled plugin that still reports an error did not load cleanly: never a pass.
  if (!failed && /enabled/i.test(status)) {
    return entry.error != null ? { outcome: 'fail', reason: `enabled but reports an error: ${status} ${entry.error}`.trim() } : { outcome: 'loaded', reason: status };
  }
  const detail = `${status} ${entry.error ?? ''}`.trim();
  if (!failed) return { outcome: 'fail', reason: `unexpected status: ${detail}` };
  const error = entry.error ?? '';
  const deps = declaredDependencies(manifest);
  if (deps.some((d) => d.internal && namesMissingDependency(error, d.name, d.marketplace ?? MARKETPLACE_NAME))) {
    return { outcome: 'fail', reason: `missing ${MARKETPLACE_NAME}-internal dependency: ${detail}` };
  }
  // UNCHECKED only when EVERY error is accounted for by "dependency <declared external dep> not installed".
  const externals = deps.filter((d) => !d.internal && namesMissingDependency(error, d.name, d.marketplace));
  if (externals.length && !leftoverError(error, externals)) {
    return { outcome: 'unchecked-dependency', reason: `external dependency ${externals.map((d) => `${d.name}@${d.marketplace}`).join(', ')} not installed: ${detail}` };
  }
  return { outcome: 'fail', reason: `failed to load: ${detail}` };
}

/** Problem text for one comparison result, or null when the trees are the same. */
export function compareProblem(what, cmp) {
  if (cmp.status === 'same') return null;
  if (cmp.status === 'different') return `${what} differs:\n${cmp.diff}`;
  return `${what} could not be compared: ${cmp.diff}`;
}

/**
 * Final decision for one plugin (pure, no I/O).
 *   install:   { status, out } of `claude plugin install`
 *   problems:  parity problems found after a successful install
 *   listEntry: parsed `claude plugin list` entry, or undefined
 * An install-stage failure is always FAIL, never UNCHECKED. Only the post-install load
 * check can be UNCHECKED, and only for an external dependency the plugin declares.
 * Returns { status: 'PASS' | 'FAIL', loadUnchecked, messages }.
 */
export function decidePlugin({ manifest, install, problems = [], listEntry }) {
  if (install.status !== 0) {
    return { status: 'FAIL', loadUnchecked: false, messages: [`install failed (exit ${install.status}): ${install.out}`] };
  }
  if (problems.length) return { status: 'FAIL', loadUnchecked: false, messages: problems };
  const load = classifyLoad(listEntry, manifest);
  if (load.outcome === 'fail') return { status: 'FAIL', loadUnchecked: false, messages: [`load check: ${load.reason}`] };
  if (load.outcome === 'unchecked-dependency') return { status: 'PASS', loadUnchecked: true, messages: [load.reason] };
  return { status: 'PASS', loadUnchecked: false, messages: [] };
}

/** Process exit code: non-zero when any decision is FAIL or when there is no decision at all. */
export function exitCodeFor(decisions) {
  if (decisions.length === 0) return 1; // nothing checked is never a pass
  return decisions.some((d) => d.status === 'FAIL') ? 1 : 0;
}

/** Skill ZIP expected in dist for an installed skill: exact name, version from the installed SKILL.md. */
export function skillZipFor(skill, version) {
  return skillZipName({ skill, version });
}

/**
 * Decides which skill ZIP must exist in dist for an installed skill.
 * skillMdText is the installed SKILL.md (null when missing); distFiles are the file names in dist.
 * Returns { zip, problem }: problem is a FAIL message or null.
 */
export function skillZipDecision(skill, skillMdText, distFiles) {
  const version = skillMdText === null ? null : parseFrontmatter(skillMdText).version;
  if (!version) return { zip: null, problem: `installed skills/${skill}/SKILL.md has no metadata.version` };
  const zip = skillZipFor(skill, version);
  if (!distFiles.includes(zip)) return { zip, problem: `missing skill ZIP ${zip} in dist` };
  return { zip, problem: null };
}
