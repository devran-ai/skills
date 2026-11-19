// Package rules. Every rule returns { id, title, status: 'PASS' | 'FAIL' | 'UNCHECKED', details: string[] }.
// Details list offending paths only; privacy findings never include the matched line.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readZip } from './zip.mjs';
import { CLAUDE_CODE_ONLY_SKILLS, UPLOAD_CAPABLE_SKILLS, discover, parseFrontmatter, walkFiles } from './common.mjs';

export const ALLOWED_SKILL_KEYS = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];

// Windows install path estimate for the path-budget rule:
//   C:\Users\<20-char user>\.claude\plugins\cache\devran\<plugin>\<version>\<relpath>
// ESTIMATE until the Windows CI job measures the real prefix (T-06). Do not treat as measured.
export const WINDOWS_PATH_PREFIX_TEMPLATE = 'C:\\Users\\' + 'u'.repeat(20) + '\\.claude\\plugins\\cache\\devran\\';
export const WINDOWS_PATH_SAFETY_MARGIN = 40;
export const WINDOWS_PATH_LIMIT = 260;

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

export function ruleNoCarriageReturns({ treeRoot, distDir }) {
  const title = 'no CR bytes in any file under plugins/ (tree and ZIP contents)';
  const details = [];
  const { files } = walkFiles(join(treeRoot, 'plugins'));
  for (const rel of files) {
    if (readFileSync(join(treeRoot, 'plugins', rel)).includes(0x0d)) details.push(`plugins/${rel}`);
  }
  for (const zip of listZips(distDir)) {
    for (const e of loadZip(distDir, zip)) {
      if (!e.isDir && e.data().includes(0x0d)) details.push(`${zip}!${e.name}`);
    }
  }
  return result('no-cr', title, details.length ? 'FAIL' : 'PASS', details);
}

/** Estimated Windows install path length for one file. */
export function windowsPathLength(plugin, version, rel) {
  return `${WINDOWS_PATH_PREFIX_TEMPLATE}${plugin}\\${version}\\${rel.replace(/\//g, '\\')}`.length;
}

export function rulePathBudget({ treeRoot }) {
  const title = `Windows path budget: estimated install path + ${WINDOWS_PATH_SAFETY_MARGIN} < ${WINDOWS_PATH_LIMIT} (ESTIMATE until the Windows CI job measures it, T-06)`;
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

/** Parses a term file: one literal term per line, '#' comments and blank lines ignored. */
export function parseTerms(text) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

/**
 * Reports label:line:term for each line containing a term (case-insensitive, UTF-8 text, NFC and NFD
 * forms compared); never the line itself.
 */
export function scanText(label, text, terms, details) {
  const seen = new Set();
  for (const form of ['NFC', 'NFD']) {
    const lines = text.normalize(form).toLowerCase().split('\n');
    for (const term of terms) {
      const t = term.normalize(form).toLowerCase();
      lines.forEach((line, i) => {
        const d = `${label}:${i + 1}:${term}`;
        if (line.includes(t) && !seen.has(d)) { seen.add(d); details.push(d); }
      });
    }
  }
}

/** UTF-8 text scan plus a raw-byte scan for the term's UTF-8 bytes (as given, NFC and NFD). */
export function scanBuffer(label, buf, terms, details) {
  const found = [];
  scanText(label, buf.toString('utf8'), terms, found);
  details.push(...found);
  for (const term of terms) {
    const raw = [...new Set([term, term.normalize('NFC'), term.normalize('NFD')])].some((f) => buf.includes(Buffer.from(f, 'utf8')));
    if (raw && !found.some((d) => d.endsWith(`:${term}`))) details.push(`${label}:?:${term}`);
  }
}

export function rulePrivacyTerms({ treeRoot, distDir, env = process.env }) {
  const title = 'privacy terms absent from tree and ZIPs (terms from PRIVACY_TERMS_FILE)';
  const file = env.PRIVACY_TERMS_FILE;
  if (!file) return result('privacy-terms', title, 'UNCHECKED', ['UNCHECKED privacy terms: no term file']);
  let terms;
  try { terms = parseTerms(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch (e) {
    return result('privacy-terms', title, 'FAIL', [`cannot read PRIVACY_TERMS_FILE: ${e.code ?? e.message}`]);
  }
  if (!terms.length) return result('privacy-terms', title, 'FAIL', ['PRIVACY_TERMS_FILE holds no terms']);
  const details = [];
  for (const rel of walkFiles(join(treeRoot, 'plugins')).files) {
    const path = `plugins/${rel}`;
    scanText(`${path} (path)`, path, terms, details);
    scanBuffer(path, readFileSync(join(treeRoot, path)), terms, details);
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
    ruleNoCarriageReturns(ctx),
    rulePathBudget(ctx),
    rulePrivacyTerms(ctx),
  ];
}
