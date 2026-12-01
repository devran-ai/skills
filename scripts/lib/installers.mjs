// Builds the install packages (installers, README, guides, checksums) from the repository sources and the
// ZIPs that build-dist produced. Node stdlib only. Everything in the output comes from the commit and from
// those ZIPs, with fixed timestamps and sorted entries, so one commit gives identical bytes.
//
// Sources (all under installers/ in the tree):
//   install.sh install-mac.command install.ps1 install-windows.cmd   one copy, shipped into every package
//   packages.json                                                     per-plugin data for the README texts
//   readme/{start-here,combined,plugin}.txt                           README.txt templates
//   guides/{devran,<plugin>}-user-guide.md                            guide templates with a marked part per channel
// plus plugins/<plugin>/CHANGELOG.md, which becomes guides/CHANGELOG.md of each package.
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { writeZip } from './zip.mjs';
import { MARKETPLACE_NAME, UPLOAD_CAPABLE_SKILLS, discover, pluginZipName, skillZipName } from './common.mjs';
import { renderTemplate } from './template.mjs';
import { assertStandalone, standaloneChangelog, standaloneScripts, standaloneText } from './standalone.mjs';

export const COMBINED_PACKAGE = `${MARKETPLACE_NAME}-install`;
export const packageName = (plugin) => `${plugin}-install`;
export const CHECKSUMS_FILE = 'SHA256SUMS.txt';
export const SKILLS_DIR = 'skills';

// The four launchers. Mode is what the ZIP records; eol is how the text is written ('lf' unless a Windows
// shell needs CRLF: cmd.exe reads a batch file with LF endings unreliably).
export const INSTALLER_FILES = [
  { name: 'install.sh', mode: 0o755, eol: 'lf' },
  { name: 'install-mac.command', mode: 0o755, eol: 'lf' },
  { name: 'install.ps1', mode: 0o644, eol: 'lf' },
  { name: 'install-windows.cmd', mode: 0o644, eol: 'crlf' },
];

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Text as LF, or as CRLF for eol 'crlf'. Whatever line endings the source had, the result is uniform. */
export function toEol(text, eol) {
  const lf = text.replace(/\r\n/g, '\n');
  return eol === 'crlf' ? lf.replace(/\n/g, '\r\n') : lf;
}

// Sources are read as LF text, so a checkout with CRLF endings renders the same as one with LF.
const readText = (path) => readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

/** Names in install.sh's ALL="..." and install.ps1's $all = @('...') lists. */
export function installerPluginLists(treeRoot) {
  const sh = /^ALL="([^"]*)"/m.exec(readText(join(treeRoot, 'installers', 'install.sh')));
  const ps = /^\$all = @\(([^)]*)\)/m.exec(readText(join(treeRoot, 'installers', 'install.ps1')));
  return {
    sh: sh ? sh[1].split(/\s+/).filter(Boolean) : null,
    ps: ps ? [...ps[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : null,
  };
}

/** Reads and validates every source. Throws with a list of problems. */
export function loadSources(treeRoot) {
  const { plugins, skills } = discover(treeRoot);
  const root = join(treeRoot, 'installers');
  const problems = [];
  if (!existsSync(root)) throw new Error('no installers/ folder in the tree');
  const names = plugins.map((p) => p.name);

  const scripts = {};
  for (const f of INSTALLER_FILES) {
    const p = join(root, f.name);
    if (!existsSync(p)) problems.push(`installers/${f.name}: missing`); else scripts[f.name] = readText(p);
  }
  const lists = existsSync(join(root, 'install.sh')) && existsSync(join(root, 'install.ps1')) ? installerPluginLists(treeRoot) : { sh: null, ps: null };
  const same = (a, b) => [...a].sort().join(' ') === [...b].sort().join(' ');
  if (!lists.sh || !same(lists.sh, names)) problems.push(`installers/install.sh: ALL="..." is [${(lists.sh ?? []).join(' ')}], the plugins are [${names.join(' ')}]`);
  if (!lists.ps || !same(lists.ps, names)) problems.push(`installers/install.ps1: $all is [${(lists.ps ?? []).join(' ')}], the plugins are [${names.join(' ')}]`);
  // PowerShell 5.1 reads a script without a byte order mark as ANSI: keep the Windows files ASCII.
  for (const n of ['install.ps1', 'install-windows.cmd']) if (scripts[n] && /[^\x00-\x7f]/.test(scripts[n])) problems.push(`installers/${n}: contains a non-ASCII character`);

  let data = {};
  try { data = JSON.parse(readText(join(root, 'packages.json'))); } catch (e) { problems.push(`installers/packages.json: ${e.message}`); }
  for (const n of names) {
    const d = data[n];
    if (!d) { problems.push(`installers/packages.json: no entry for ${n}`); continue; }
    if (typeof d.summary !== 'string' || !d.summary) problems.push(`installers/packages.json: ${n}.summary is missing`);
    if (!/^\d+\.\d+\.\d+$/.test(d.claude_min ?? '')) problems.push(`installers/packages.json: ${n}.claude_min is not x.y.z`);
    if (!Array.isArray(d.requirements)) problems.push(`installers/packages.json: ${n}.requirements is not an array`);
    if (d.earlier !== null && typeof d.earlier !== 'string') problems.push(`installers/packages.json: ${n}.earlier is neither a name nor null`);
  }
  for (const n of Object.keys(data)) if (!names.includes(n)) problems.push(`installers/packages.json: ${n} is not a plugin`);

  const readme = {};
  for (const n of ['start-here', 'combined', 'plugin']) {
    const p = join(root, 'readme', `${n}.txt`);
    if (existsSync(p)) readme[n] = readText(p); else problems.push(`installers/readme/${n}.txt: missing`);
  }
  const guides = {};
  for (const n of ['devran', ...names]) {
    const p = join(root, 'guides', `${n}-user-guide.md`);
    if (existsSync(p)) guides[n] = readText(p); else problems.push(`installers/guides/${n}-user-guide.md: missing`);
  }
  const changelogs = {};
  for (const p of plugins) {
    const f = join(p.path, 'CHANGELOG.md');
    if (existsSync(f)) changelogs[p.name] = readText(f); else problems.push(`plugins/${p.name}/CHANGELOG.md: missing`);
  }
  if (problems.length) throw new Error(`installer sources are not usable:\n  ${problems.join('\n  ')}`);

  const info = {};
  for (const p of plugins) {
    const own = skills.filter((s) => s.plugin === p.name);
    if (own.length !== 1) throw new Error(`plugins/${p.name}: expected exactly one skill folder, found ${own.length}`);
    const skill = own[0];
    const uploadable = UPLOAD_CAPABLE_SKILLS.includes(skill.skill);
    if (uploadable && !skill.version) throw new Error(`plugins/${p.name}/skills/${skill.skill}/SKILL.md: no metadata.version`);
    info[p.name] = {
      name: p.name, version: p.version, skill: skill.skill,
      skillVersion: skill.version,
      skillZip: uploadable ? skillZipName(skill) : null,
      command: `/${p.name}:${skill.skill}`, bareCommand: `/${skill.skill}`,
      ...data[p.name],
    };
  }
  return { names, info, scripts, readme, guides, changelogs };
}

const WRAP = 120;

/** Wraps text to WRAP columns: first line starts with `first`, the others with `rest`. */
export function wrapText(text, first, rest) {
  const lines = [];
  let line = first;
  let empty = true;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (!empty && line.length + 1 + word.length > WRAP) { lines.push(line); line = rest + word; } else { line += (empty ? '' : ' ') + word; }
    empty = false;
  }
  lines.push(line);
  return lines.join('\n');
}

function valuesFor(src, own, skillFlavour) {
  const need = () => { if (!own) throw new Error('this token needs a plugin; this text is not tied to one'); return own; };
  const of = (arg, field) => {
    const i = arg ? src.info[arg] : need();
    if (!i) throw new Error(`unknown plugin "${arg}"`);
    return i[field];
  };
  const rows = src.names.map((n) => [`${n} ${src.info[n].version}`, src.info[n].command, src.info[n].summary]);
  const w0 = Math.max(...rows.map((r) => r[0].length));
  const w1 = Math.max(...rows.map((r) => r[1].length));
  return {
    plugin: () => need().name,
    version: (a) => of(a, 'version'),
    skill_version: (a) => of(a, 'skillVersion'),
    skill_zip: (a) => of(a, 'skillZip'),
    cmd: () => (skillFlavour ? need().bareCommand : need().command),
    summary: () => wrapText(need().summary, '', '   '),
    earlier: () => need().earlier,
    claude_min: () => need().claude_min,
    requirements: () => need().requirements.map((r) => wrapText(r, '   - ', '     ')).join('\n'),
    plugin_list: () => src.names.join(', '),
    plugin_table: () => rows.map((r) => wrapText(r[2], `   ${r[0].padEnd(w0)}   ${r[1].padEnd(w1)}   `, ' '.repeat(9 + w0 + w1))).join('\n'),
  };
}

function render(text, source, src, own, flags) {
  const f = new Set(flags);
  if (own?.skillZip) f.add('skill_zip');
  if (own?.earlier) f.add('earlier');
  if (own?.requirements?.length) f.add('has_requirements');
  return renderTemplate(text, { flags: f, values: valuesFor(src, own, f.has('skill')), source });
}

/**
 * Builds the packages in memory. Returns { packages: { <name>: Map(relPath -> { data, mode }) }, top: Map }.
 * `readDist(name)` returns the Buffer of a ZIP in dist (plugin ZIPs and skill ZIPs).
 */
export function buildPackages(treeRoot, readDist, { only = null } = {}) {
  const src = loadSources(treeRoot);
  const packages = {};
  // Standalone: only the named plugins, one package each, with nothing about the rest of the set in the texts.
  const keep = only ? src.names.filter((n) => only.includes(n)) : null;
  if (only) {
    const unknown = only.filter((n) => !src.names.includes(n));
    if (unknown.length) throw new Error(`--only names unknown plugins: ${unknown.join(', ')} (known: ${src.names.join(', ')})`);
    if (!keep.length) throw new Error('--only names no plugin');
  }
  const scripts = keep ? standaloneScripts(src.scripts, keep, src.names) : src.scripts;
  const eolText = (text, eol = 'lf') => Buffer.from(toEol(text, eol), 'utf8');
  const launchers = (files) => {
    for (const f of INSTALLER_FILES) files.set(f.name, { data: eolText(scripts[f.name], f.eol), mode: f.mode });
  };
  const sums = (files, names) => names.slice().sort().map((n) => `${sha256(files.get(n).data)}  ${n}`).join('\n') + '\n';
  const text = (data) => ({ data: eolText(data), mode: 0o644 });

  // One package per plugin.
  for (const n of (keep ?? src.names)) {
    const i = src.info[n];
    const files = new Map();
    const zip = pluginZipName({ name: n, version: i.version });
    files.set(zip, { data: readDist(zip), mode: 0o644 });
    launchers(files);
    const flags = keep ? ['single', 'standalone'] : ['single'];
    const shape = (t) => (keep ? standaloneText(t, keep, src.names) : t);
    files.set('README.txt', text(shape(render(src.readme.plugin, 'installers/readme/plugin.txt', src, i, flags))));
    files.set(CHECKSUMS_FILE, text(sums(files, [zip])));
    files.set(`guides/${n}-user-guide.md`, text(shape(render(src.guides[n], `installers/guides/${n}-user-guide.md`, src, i, flags))));
    files.set('guides/CHANGELOG.md', text(keep ? standaloneChangelog(src.changelogs[n], keep, src.names) : src.changelogs[n]));
    if (keep) assertStandalone(files, keep, src.names);
    packages[packageName(n)] = files;
  }

  if (keep) return { packages, startHere: null, names: keep };

  // The combined package.
  {
    const files = new Map();
    const zips = src.names.map((n) => pluginZipName({ name: n, version: src.info[n].version }));
    for (const z of zips) files.set(z, { data: readDist(z), mode: 0o644 });
    launchers(files);
    files.set('README.txt', text(render(src.readme.combined, 'installers/readme/combined.txt', src, null, ['combined'])));
    files.set(CHECKSUMS_FILE, text(sums(files, zips)));
    for (const n of src.names) files.set(`guides/${n}-user-guide.md`, text(render(src.guides[n], `installers/guides/${n}-user-guide.md`, src, src.info[n], ['combined'])));
    files.set('guides/devran-user-guide.md', text(render(src.guides.devran, 'installers/guides/devran-user-guide.md', src, null, ['combined'])));
    const changelog = ['# Devran plugins: changelogs', '', 'One section per plugin: the CHANGELOG.md of each plugin.', ''];
    for (const n of src.names) changelog.push('---', '', src.changelogs[n].trim(), '');
    files.set('guides/CHANGELOG.md', text(changelog.join('\n')));
    packages[COMBINED_PACKAGE] = files;
  }

  // Skill ZIPs for claude.ai, with the skill flavour of the guides.
  {
    const files = new Map();
    const zips = src.names.filter((n) => src.info[n].skillZip).map((n) => src.info[n].skillZip);
    for (const z of zips) files.set(z, { data: readDist(z), mode: 0o644 });
    files.set(CHECKSUMS_FILE, text(sums(files, zips)));
    for (const n of src.names.filter((x) => src.info[x].skillZip)) {
      files.set(`guides/${n}-user-guide.md`, text(render(src.guides[n], `installers/guides/${n}-user-guide.md`, src, src.info[n], ['skill'])));
    }
    files.set('guides/devran-user-guide.md', text(render(src.guides.devran, 'installers/guides/devran-user-guide.md', src, null, ['skill'])));
    packages[SKILLS_DIR] = files;
  }
  return { packages, startHere: text(render(src.readme['start-here'], 'installers/readme/start-here.txt', src, null, [])), names: src.names };
}

/** ZIP entries for a package: root folder, explicit directory entries, files with their modes. */
export function packageEntries(name, files) {
  const entries = [{ name: `${name}/`, dir: true }];
  const dirs = new Set();
  for (const [rel, f] of files) {
    const parts = rel.split('/');
    for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
    entries.push({ name: `${name}/${rel}`, data: f.data, mode: f.mode });
  }
  for (const d of dirs) entries.push({ name: `${name}/${d}/`, dir: true });
  return entries;
}

/** What a previous installer build leaves in the out dir; anything else makes prepareInstallerOutDir refuse. */
export const isInstallerOutput = (name) => name === 'README.txt' || name === CHECKSUMS_FILE || name === SKILLS_DIR || /-install(\.zip)?$/.test(name);

export function prepareInstallerOutDir(out) {
  if (!existsSync(out)) { mkdirSync(out, { recursive: true }); return; }
  if (!lstatSync(out).isDirectory()) throw new Error(`--out ${out} is not a directory`);
  const names = readdirSync(out);
  const foreign = names.filter((n) => !isInstallerOutput(n));
  if (foreign.length) throw new Error(`--out ${out} holds files that are not installer build output: ${foreign.join(', ')}`);
  for (const n of names) rmSync(join(out, n), { recursive: true, force: true });
}

/**
 * Writes the packages as folders and ZIPs under out. Returns [{ file, sha256, bytes }] for the ZIPs in
 * out/SHA256SUMS.txt (the install packages), sorted by name.
 */
export function writeInstallerOutput(out, built, { mtime }) {
  prepareInstallerOutDir(out);
  const writeTree = (dir, files) => {
    for (const [rel, f] of files) {
      const p = join(dir, rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, f.data);
      chmodSync(p, f.mode);
    }
  };
  const results = [];
  for (const [name, files] of Object.entries(built.packages)) {
    writeTree(join(out, name), files);
    if (name === SKILLS_DIR) continue;
    const buf = writeZip(packageEntries(name, files), { mtime });
    writeFileSync(join(out, `${name}.zip`), buf);
    results.push({ file: `${name}.zip`, sha256: sha256(buf), bytes: buf.length });
  }
  results.sort((a, b) => (a.file < b.file ? -1 : 1));
  if (built.startHere) writeFileSync(join(out, 'README.txt'), built.startHere.data);
  writeFileSync(join(out, CHECKSUMS_FILE), results.map((r) => `${r.sha256}  ${r.file}`).join('\n') + '\n');
  return results;
}

/** Name of the install ZIP that a plugin release carries. */
export const installZipName = (plugin) => `${packageName(plugin)}.zip`;
