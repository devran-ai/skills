// Package rules. Every rule returns { id, title, status: 'PASS' | 'FAIL' | 'UNCHECKED', details: string[] }.
// Details list offending paths only; privacy findings never include the matched line.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readZip } from './zip.mjs';
import {
  CLAUDE_CODE_ONLY_SKILLS, MARKETPLACE_NAME, UPLOAD_CAPABLE_SKILLS, UsageError, discover, parseFrontmatter, pluginZipName, run, skillZipName, walkFiles,
} from './common.mjs';

export { UsageError };

export const ALLOWED_SKILL_KEYS = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];

// Windows install path estimate for the path-budget rule:
//   C:\Users\<20-char user>\.claude\plugins\cache\devran\<plugin>\<version>\<relpath>
// The estimate assumes a 20-character user name (longer than a CI runner's). The windows-path-budget CI job
// measures the real install paths (scripts/measure-install-paths.mjs) and prints them in its job summary.
export const WINDOWS_ASSUMED_USER_LENGTH = 20;
export const WINDOWS_PATH_PREFIX_TEMPLATE = 'C:\\Users\\' + 'u'.repeat(WINDOWS_ASSUMED_USER_LENGTH) + '\\.claude\\plugins\\cache\\devran\\';
export const WINDOWS_PATH_SAFETY_MARGIN = 40;
export const WINDOWS_PATH_LIMIT = 260;

export const CATALOG_PATH = '.claude-plugin/marketplace.json';
export const CATALOG_REPO_URL = 'https://github.com/devran-ai/skills.git';
export const CHECKSUMS_FILE = 'SHA256SUMS.txt';

const result = (id, title, status, details = []) => ({ id, title, status, details });

/** ZIP files in dist, sorted. Returns [] when the dir is missing. */
export function listZips(distDir) {
  if (!distDir || !existsSync(distDir)) return [];
  return readdirSync(distDir).filter((n) => n.endsWith('.zip')).sort();
}

function loadZip(distDir, name) {
  return readZip(readFileSync(join(distDir, name)));
}

/**
 * Expected root folder of a ZIP, from its file name: "<skill>-v<ver>-lts.zip" -> skill,
 * "<plugin>-<semver>.zip" -> plugin. Returns null for any other name.
 */
export function expectedRoot(zipName) {
  const skill = /^(.+)-v\d[^/]*-lts\.zip$/.exec(zipName);
  if (skill) return skill[1];
  const plugin = /^(.+)-\d+\.\d+\.\d+[^/]*\.zip$/.exec(zipName);
  return plugin ? plugin[1] : null;
}

/** Root folder of a ZIP: the one expected from its name, else the first path segment of its first entry. */
function zipRoot(entries, zipName) {
  return (zipName && expectedRoot(zipName)) || (entries.length ? entries[0].name.split('/')[0] : null);
}

function skillMdChecks(label, text, details) {
  const fm = parseFrontmatter(text);
  if (fm.error) { details.push(`${label}: ${fm.error}`); return; }
  const bad = fm.keys.filter((k) => !ALLOWED_SKILL_KEYS.includes(k));
  if (bad.length) details.push(`${label}: disallowed frontmatter keys: ${bad.join(', ')}`);
}

export function ruleSkillFrontmatter({ treeRoot, distDir }) {
  const title = `upload-capable skills: SKILL.md frontmatter keys are within {${ALLOWED_SKILL_KEYS.join(', ')}}`;
  const details = [];
  const { skills } = discover(treeRoot);
  for (const name of UPLOAD_CAPABLE_SKILLS) {
    const s = skills.find((x) => x.skill === name);
    if (!s) { details.push(`skill ${name}: not found in tree`); continue; }
    const md = join(s.path, 'SKILL.md');
    if (!existsSync(md)) { details.push(`plugins/${s.plugin}/skills/${name}/SKILL.md: missing`); continue; }
    skillMdChecks(`plugins/${s.plugin}/skills/${name}/SKILL.md`, readFileSync(md, 'utf8'), details);
  }
  for (const zip of listZips(distDir).filter((n) => /-v[^/]*-lts\.zip$/.test(n))) {
    const entries = loadZip(distDir, zip);
    const root = zipRoot(entries, zip);
    const e = entries.find((x) => x.name === `${root}/SKILL.md`);
    if (!e) { details.push(`${zip}: no ${root}/SKILL.md`); continue; }
    skillMdChecks(`${zip}!${e.name}`, e.data().toString('utf8'), details);
  }
  return result('skill-frontmatter', title, details.length ? 'FAIL' : 'PASS', details);
}

export function ruleNoAiddSkillZip({ distDir }) {
  const title = 'no aidd-orchestrator skill ZIP exists (Claude Code only; the plugin ZIP is allowed)';
  const details = [];
  for (const zip of listZips(distDir)) {
    if (CLAUDE_CODE_ONLY_SKILLS.some((s) => zip.startsWith(`${s}-v`))) { details.push(`${zip}: skill-style ZIP name`); continue; }
    const entries = loadZip(distDir, zip);
    for (const s of CLAUDE_CODE_ONLY_SKILLS) {
      if (entries.some((e) => e.name === `${s}/SKILL.md`)) details.push(`${zip}: has ${s}/SKILL.md at the ZIP root (skill layout)`);
    }
  }
  return result('no-aidd-skill-zip', title, details.length ? 'FAIL' : 'PASS', details);
}

/** Every entry of every ZIP must sit under the single root folder named after the package. */
export function ruleZipRoot({ distDir }) {
  const title = 'every ZIP entry sits under one root folder named after the package';
  const zips = listZips(distDir);
  if (!zips.length) return result('zip-root', title, 'FAIL', [`no ZIP files found in ${distDir ?? '(no dist dir)'}`]);
  const details = [];
  for (const zip of zips) {
    const entries = loadZip(distDir, zip);
    const root = expectedRoot(zip);
    if (!root) { details.push(`${zip}: file name matches neither <plugin>-<version>.zip nor <skill>-v<version>-lts.zip`); continue; }
    if (!entries.some((e) => e.name === `${root}/`)) details.push(`${zip}: no ${root}/ directory entry`);
    for (const e of entries) {
      if (e.name !== `${root}/` && !e.name.startsWith(`${root}/`)) details.push(`${zip}: ${e.name} is outside ${root}/`);
    }
  }
  return result('zip-root', title, details.length ? 'FAIL' : 'PASS', details);
}

function ruleFileInZips(id, fileName, { distDir }) {
  const title = `${fileName} inside every ZIP at the root folder`;
  const zips = listZips(distDir);
  if (!zips.length) return result(id, title, 'FAIL', [`no ZIP files found in ${distDir ?? '(no dist dir)'}`]);
  const details = [];
  for (const zip of zips) {
    const entries = loadZip(distDir, zip);
    const root = zipRoot(entries, zip);
    if (!entries.some((e) => !e.isDir && e.name === `${root}/${fileName}`)) details.push(`${zip}: missing ${root}/${fileName}`);
  }
  return result(id, title, details.length ? 'FAIL' : 'PASS', details);
}

export const ruleLicenseInZips = (ctx) => ruleFileInZips('license-in-zips', 'LICENSE.txt', ctx);
export const ruleNoticeInZips = (ctx) => ruleFileInZips('notice-in-zips', 'NOTICE.txt', ctx);

/**
 * ZIP file names a tree must produce: one per plugin and one per upload-capable skill, at the versions
 * in plugin.json and SKILL.md. `problems` lists a skill that is missing, duplicated or has no version.
 */
export function expectedDistFiles(treeRoot) {
  const { plugins, skills } = discover(treeRoot);
  const files = plugins.map(pluginZipName);
  const problems = [];
  for (const name of UPLOAD_CAPABLE_SKILLS) {
    const matches = skills.filter((s) => s.skill === name);
    if (matches.length !== 1) { problems.push(`skill ${name}: found ${matches.length} times in the tree (expected 1)`); continue; }
    const s = matches[0];
    if (!s.version) { problems.push(`plugins/${s.plugin}/skills/${name}/SKILL.md: no metadata.version`); continue; }
    files.push(skillZipName(s));
  }
  return { files, problems };
}

/** dist must hold exactly the expected ZIPs plus SHA256SUMS.txt: a missing or an extra file fails. */
export function ruleDistComplete({ treeRoot, distDir }) {
  const title = `dist holds exactly one ZIP per plugin and per upload-capable skill at the tree's versions, plus ${CHECKSUMS_FILE}`;
  if (!distDir || !existsSync(distDir)) return result('dist-complete', title, 'FAIL', [`dist dir not found: ${distDir ?? '(no dist dir)'}`]);
  const { files, problems } = expectedDistFiles(treeRoot);
  const expected = new Set([...files, CHECKSUMS_FILE]);
  const present = new Set(readdirSync(distDir));
  const details = [...problems];
  for (const n of [...expected].sort()) if (!present.has(n)) details.push(`missing ${n}`);
  for (const n of [...present].sort()) if (!expected.has(n)) details.push(`unexpected ${n}`);
  return result('dist-complete', title, details.length ? 'FAIL' : 'PASS', details);
}

const SUMS_LINE = /^([0-9a-f]{64}) {2}([^/\\\r\n]+)$/;

/** Every SHA256SUMS.txt line matches the bytes of its ZIP, and every ZIP in dist is listed. */
export function ruleDistChecksums({ distDir }) {
  const title = `${CHECKSUMS_FILE}: every line matches its ZIP's bytes and every ZIP in dist is listed`;
  if (!distDir || !existsSync(distDir)) return result('dist-checksums', title, 'FAIL', [`dist dir not found: ${distDir ?? '(no dist dir)'}`]);
  const sumsPath = join(distDir, CHECKSUMS_FILE);
  if (!existsSync(sumsPath)) return result('dist-checksums', title, 'FAIL', [`${CHECKSUMS_FILE}: missing`]);
  const details = [];
  const listed = new Set();
  const lines = readFileSync(sumsPath, 'utf8').split('\n');
  if (lines[lines.length - 1] === '') lines.pop(); // the file ends with a newline
  if (!lines.length) details.push(`${CHECKSUMS_FILE}: empty`);
  lines.forEach((line, i) => {
    const m = SUMS_LINE.exec(line);
    if (!m) { details.push(`${CHECKSUMS_FILE}:${i + 1}: not "<64 hex>  <file name>"`); return; }
    const [, sum, name] = m;
    if (listed.has(name)) { details.push(`${CHECKSUMS_FILE}:${i + 1}: ${name} listed twice`); return; }
    listed.add(name);
    if (!name.endsWith('.zip')) { details.push(`${CHECKSUMS_FILE}:${i + 1}: ${name} is not a ZIP`); return; }
    if (!existsSync(join(distDir, name))) { details.push(`${CHECKSUMS_FILE}:${i + 1}: ${name} is not in dist`); return; }
    if (createHash('sha256').update(readFileSync(join(distDir, name))).digest('hex') !== sum) details.push(`${name}: SHA-256 differs from ${CHECKSUMS_FILE}`);
  });
  for (const zip of listZips(distDir)) if (!listed.has(zip)) details.push(`${zip}: not listed in ${CHECKSUMS_FILE}`);
  return result('dist-checksums', title, details.length ? 'FAIL' : 'PASS', details);
}

const GIT_SHA = /^[0-9a-f]{40}$/;

/** Numeric semver compare of two x.y.z strings: negative, 0 or positive. */
const compareSemver = (a, b) => {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

/** The marketplace catalog lists exactly the plugins of the tree, each as a git-subdir entry pinned by tag. */
export function ruleCatalogEntries({ treeRoot, repo = '.' }) {
  const title = `catalog ${CATALOG_PATH}: one entry per plugin, git-subdir at ${CATALOG_REPO_URL}, path plugins/<name>, ref <name>--v<x.y.z> not above the plugin.json version (no test suffix), no version field, sha absent or 40 hex and equal to the commit that refs/tags/<ref> points to in the repository`;
  const file = join(treeRoot, ...CATALOG_PATH.split('/'));
  if (!existsSync(file)) return result('catalog-entries', title, 'FAIL', [`${CATALOG_PATH}: missing`]);
  let catalog;
  try { catalog = JSON.parse(readFileSync(file, 'utf8')); } catch (e) {
    return result('catalog-entries', title, 'FAIL', [`${CATALOG_PATH}: not valid JSON (${e.message})`]);
  }
  const details = [];
  if (catalog?.name !== MARKETPLACE_NAME) details.push(`${CATALOG_PATH}: name is ${JSON.stringify(catalog?.name)}, expected "${MARKETPLACE_NAME}"`);
  if (!Array.isArray(catalog?.plugins)) {
    details.push(`${CATALOG_PATH}: "plugins" is not an array`);
    return result('catalog-entries', title, 'FAIL', details);
  }
  const { plugins } = discover(treeRoot);
  const names = catalog.plugins.map((e) => e?.name);
  for (const n of new Set(names.filter((n, i) => names.indexOf(n) !== i))) details.push(`catalog entry ${n}: listed more than once`);
  for (const p of plugins) if (!names.includes(p.name)) details.push(`plugins/${p.name}: no catalog entry`);
  for (const e of catalog.plugins) {
    const p = plugins.find((x) => x.name === e?.name);
    if (!p) { details.push(`catalog entry ${JSON.stringify(e?.name)}: no plugins/ folder of that name`); continue; }
    const at = `catalog entry ${p.name}`;
    const s = e.source;
    if (!s || typeof s !== 'object' || s.source !== 'git-subdir') details.push(`${at}: source is not a git-subdir object`);
    else {
      if (s.url !== CATALOG_REPO_URL) details.push(`${at}: source.url is ${JSON.stringify(s.url)}, expected ${CATALOG_REPO_URL}`);
      if (s.path !== `plugins/${p.name}`) details.push(`${at}: source.path is ${JSON.stringify(s.path)}, expected plugins/${p.name}`);
      const refVersion = typeof s.ref === 'string' && s.ref.startsWith(`${p.name}--v`) ? s.ref.slice(p.name.length + 3) : null;
      const refMatch = refVersion !== null && /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(refVersion) ? [s.ref, refVersion] : null;
      if (!refMatch) details.push(`${at}: source.ref is ${JSON.stringify(s.ref)}, expected ${p.name}--v<major>.<minor>.<patch> (no test suffix)`);
      else if (!/^\d+\.\d+\.\d+$/.test(p.version)) details.push(`${at}: plugin.json version ${p.version} has a prerelease or build part; the ref cannot be compared`);
      else if (compareSemver(refMatch[1], p.version) > 0) details.push(`${at}: source.ref ${s.ref} is above the plugin.json version ${p.version}`);
      if (s.sha !== undefined) {
        if (!(typeof s.sha === 'string' && GIT_SHA.test(s.sha))) details.push(`${at}: source.sha is not 40 hex characters`);
        else if (refMatch) {
          // The client installs the sha, not the tag, so the two must name the same commit.
          const r = run('git', ['-C', repo, 'rev-parse', '--verify', '--quiet', `refs/tags/${s.ref}^{commit}`]);
          const tagSha = r.status === 0 ? r.stdout.trim() : null;
          if (!tagSha) details.push(`${at}: tag ${s.ref} is missing in the repository ${repo}, so source.sha cannot be checked (fetch the tags, for example git fetch --tags)`);
          else if (tagSha !== s.sha) details.push(`${at}: source.sha ${s.sha} differs from the commit ${tagSha} that tag ${s.ref} points to`);
        }
      }
    }
    if ('version' in e) details.push(`${at}: has a version field (the version comes from plugin.json)`);
  }
  return result('catalog-entries', title, details.length ? 'FAIL' : 'PASS', details);
}

export const BINARY_SNIFF_BYTES = 8192;

/** A file is binary when a NUL byte occurs in its first 8 KiB. */
export const isBinary = (buf) => buf.subarray(0, BINARY_SNIFF_BYTES).includes(0);

/** Text files keep the strict no-CR rule; binary files are skipped and listed in the rule note. */
export function ruleNoCarriageReturns({ treeRoot, distDir }) {
  const title = 'no CR bytes in any text file under plugins/ (tree and ZIP contents; binary files skipped and listed)';
  const details = [];
  const skipped = [];
  const check = (label, buf) => {
    if (isBinary(buf)) skipped.push(label);
    else if (buf.includes(0x0d)) details.push(label);
  };
  const { files } = walkFiles(join(treeRoot, 'plugins'));
  for (const rel of files) check(`plugins/${rel}`, readFileSync(join(treeRoot, 'plugins', rel)));
  for (const zip of listZips(distDir)) {
    for (const e of loadZip(distDir, zip)) {
      if (!e.isDir) check(`${zip}!${e.name}`, e.data());
    }
  }
  const r = result('no-cr', title, details.length ? 'FAIL' : 'PASS', details);
  r.skippedBinary = skipped;
  r.note = `skipped ${skipped.length} binary file(s)${skipped.length ? `: ${skipped.join(', ')}` : ''}`;
  return r;
}

/** Estimated Windows install path length for one file. */
export function windowsPathLength(plugin, version, rel) {
  return `${WINDOWS_PATH_PREFIX_TEMPLATE}${plugin}\\${version}\\${rel.replace(/\//g, '\\')}`.length;
}

export function rulePathBudget({ treeRoot }) {
  const title = `Windows path budget: estimated install path (${WINDOWS_ASSUMED_USER_LENGTH}-character user name) + ${WINDOWS_PATH_SAFETY_MARGIN} < ${WINDOWS_PATH_LIMIT}`;
  const details = [];
  let longest = { len: 0, path: '' };
  const { plugins } = discover(treeRoot);
  for (const p of plugins) {
    for (const rel of walkFiles(p.path).files) {
      const len = windowsPathLength(p.name, p.version, rel);
      if (len > longest.len) longest = { len, path: `plugins/${p.name}/${rel}` };
      if (len + WINDOWS_PATH_SAFETY_MARGIN >= WINDOWS_PATH_LIMIT) details.push(`plugins/${p.name}/${rel}: ${len} + ${WINDOWS_PATH_SAFETY_MARGIN} >= ${WINDOWS_PATH_LIMIT}`);
    }
  }
  const r = result('path-budget', title, details.length ? 'FAIL' : 'PASS', details);
  r.note = `longest estimated path: ${longest.len} chars (${longest.path})`;
  return r;
}

export const REGEX_PREFIX = 're:';
const isRegexTerm = (t) => t.startsWith(REGEX_PREFIX);

/** Term lines of a file as [{ line, term }]: only the line ending is stripped from "re:" patterns. */
function termLines(text) {
  const out = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim();
    if (!t || t.startsWith('#')) return;
    // A regex keeps trailing (and inner) whitespace: only leading whitespace before "re:" is dropped.
    out.push({ line: i + 1, term: raw.trimStart().startsWith(REGEX_PREFIX) ? raw.trimStart() : t });
  });
  return out;
}

/**
 * Parses a term file: one term per line, '#' comments and blank lines ignored.
 * A line starting with "re:" is a case-sensitive JavaScript regular expression, taken verbatim up to the
 * line ending (trailing spaces are part of the pattern); any other line is a trimmed literal,
 * case-insensitive term.
 */
export function parseTerms(text) {
  return termLines(text).map((x) => x.term);
}

/**
 * Validates the regex lines of a term file. Returns "line N: ..." messages without the pattern text
 * (the term list is private); an empty list means every regex compiles.
 */
export function invalidRegexLines(text) {
  const bad = [];
  for (const { line, term } of termLines(text)) {
    if (!isRegexTerm(term)) continue;
    const src = term.slice(REGEX_PREFIX.length);
    try { if (!src) throw new Error('empty'); new RegExp(src); } catch { bad.push(`line ${line}: invalid regular expression`); }
  }
  return bad;
}

// Literal terms fold with the default and the Turkish lower-casing on both sides, so dotted/dotless I
// (I-with-dot-above, dotless-i) match their ASCII counterparts either way.
const folds = (x) => [x.toLowerCase(), x.toLocaleLowerCase('tr')];
const literalHit = (line, term) => {
  const ls = folds(line);
  return folds(term).some((t) => ls.some((l) => l.includes(t)));
};

/**
 * Reports label:line:term for each line matching a term; never the line itself. Literals are
 * case-insensitive (UTF-8 text, NFC and NFD forms compared, Turkish I variants included); "re:" terms
 * are case-sensitive regular expressions tested on the same lines. Invalid regex throws.
 */
export function scanText(label, text, terms, details) {
  const seen = new Set();
  for (const form of ['NFC', 'NFD']) {
    const lines = text.normalize(form).split('\n');
    for (const term of terms) {
      const re = isRegexTerm(term) ? new RegExp(term.slice(REGEX_PREFIX.length)) : null;
      const t = re ? null : term.normalize(form);
      lines.forEach((line, i) => {
        const d = `${label}:${i + 1}:${term}`;
        if (seen.has(d)) return;
        if (re ? re.test(line) : literalHit(line, t)) { seen.add(d); details.push(d); }
      });
    }
  }
}

/**
 * UTF-8 text scan plus a raw-byte scan. Literals: the term's UTF-8 bytes (as given, NFC and NFD).
 * Regexes: also tested against the Latin-1 decoding of the bytes, so non-UTF-8 content cannot hide a match.
 */
export function scanBuffer(label, buf, terms, details) {
  const found = [];
  scanText(label, buf.toString('utf8'), terms, found);
  details.push(...found);
  for (const term of terms) {
    let raw;
    if (isRegexTerm(term)) {
      const re = new RegExp(term.slice(REGEX_PREFIX.length));
      raw = buf.toString('latin1').split('\n').some((l) => re.test(l));
    } else {
      raw = [...new Set([term, term.normalize('NFC'), term.normalize('NFD')])].some((f) => buf.includes(Buffer.from(f, 'utf8')));
    }
    if (raw && !found.some((d) => d.endsWith(`:${term}`))) details.push(`${label}:?:${term}`);
  }
}

export function rulePrivacyTerms({ treeRoot, distDir, env = process.env }) {
  const title = 'privacy terms absent from tree and ZIPs (terms from PRIVACY_TERMS_FILE)';
  const file = env.PRIVACY_TERMS_FILE;
  if (!file) return result('privacy-terms', title, 'UNCHECKED', ['UNCHECKED privacy terms: no term file']);
  let terms;
  let text;
  try { text = readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); } catch (e) {
    return result('privacy-terms', title, 'FAIL', [`cannot read PRIVACY_TERMS_FILE: ${e.code ?? e.message}`]);
  }
  const bad = invalidRegexLines(text);
  if (bad.length) throw new UsageError(`PRIVACY_TERMS_FILE: ${bad.join('; ')}`);
  terms = parseTerms(text);
  if (!terms.length) return result('privacy-terms', title, 'FAIL', ['PRIVACY_TERMS_FILE holds no terms']);
  const details = [];
  for (const root of ['plugins', 'installers']) {
    for (const rel of walkFiles(join(treeRoot, root)).files) {
      const path = `${root}/${rel}`;
      scanText(`${path} (path)`, path, terms, details);
      scanBuffer(path, readFileSync(join(treeRoot, path)), terms, details);
    }
  }
  for (const zip of listZips(distDir)) {
    scanText(`${zip} (zip name)`, zip, terms, details);
    for (const e of loadZip(distDir, zip)) {
      scanText(`${zip}!${e.name} (path)`, e.name, terms, details);
      if (!e.isDir) scanBuffer(`${zip}!${e.name}`, e.data(), terms, details);
    }
  }
  const r = result('privacy-terms', title, details.length ? 'FAIL' : 'PASS', details);
  r.note = `${terms.length} terms checked`;
  return r;
}

/** Every rule id, in report order. runAllRules returns exactly these ids (covered by a unit test). */
export const RULE_IDS = [
  'skill-frontmatter', 'no-aidd-skill-zip', 'zip-root', 'license-in-zips', 'notice-in-zips',
  'dist-complete', 'dist-checksums', 'catalog-entries', 'no-cr', 'path-budget', 'privacy-terms',
];

/** Status given to a FAIL that the caller declared in advance with --expect-fail. It does not fail the run. */
export const EXPECTED_FAIL = 'EXPECTED FAIL';

/**
 * Applies the --expect-fail allow-list to rule results. Each listed rule id must currently FAIL:
 * its status becomes EXPECTED_FAIL (the run no longer counts it as a failure). A listed rule that does
 * not fail (PASS, or UNCHECKED) is a problem, so a stale flag cannot outlive the failure it covers.
 * An id that is not a rule is a UsageError. Every other result is returned unchanged.
 * Returns { results, problems }; the caller exits non-zero when problems is not empty.
 */
export function applyExpectedFailures(results, expected) {
  const ids = [...new Set(expected)];
  const unknown = ids.filter((id) => !RULE_IDS.includes(id));
  if (unknown.length) throw new UsageError(`unknown rule for --expect-fail: ${unknown.join(', ')} (known rules: ${RULE_IDS.join(', ')})`);
  const problems = [];
  const out = results.map((r) => {
    if (!ids.includes(r.id)) return r;
    if (r.status === 'FAIL') return { ...r, status: EXPECTED_FAIL };
    problems.push(`${r.id}: expected FAIL (--expect-fail ${r.id}) but the rule is ${r.status}; remove --expect-fail ${r.id}`);
    return r;
  });
  return { results: out, problems };
}

export function runAllRules(ctx) {
  if (!ctx.distDir || !existsSync(ctx.distDir)) {
    // ZIP-based rules cannot run; report that as a failure rather than skipping silently.
    const missing = (id, title) => result(id, title, 'FAIL', [`dist dir not found: ${ctx.distDir}`]);
    return [
      ruleSkillFrontmatter(ctx),
      missing('no-aidd-skill-zip', 'no aidd-orchestrator skill ZIP exists'),
      missing('zip-root', 'every ZIP entry sits under one root folder named after the package'),
      missing('license-in-zips', 'LICENSE.txt inside every ZIP at the root folder'),
      missing('notice-in-zips', 'NOTICE.txt inside every ZIP at the root folder'),
      ruleDistComplete(ctx),
      ruleDistChecksums(ctx),
      ruleCatalogEntries(ctx),
      ruleNoCarriageReturns(ctx),
      rulePathBudget(ctx),
      rulePrivacyTerms(ctx),
    ];
  }
  return [
    ruleSkillFrontmatter(ctx),
    ruleNoAiddSkillZip(ctx),
    ruleZipRoot(ctx),
    ruleLicenseInZips(ctx),
    ruleNoticeInZips(ctx),
    ruleDistComplete(ctx),
    ruleDistChecksums(ctx),
    ruleCatalogEntries(ctx),
    ruleNoCarriageReturns(ctx),
    rulePathBudget(ctx),
    rulePrivacyTerms(ctx),
  ];
}
