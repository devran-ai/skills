// Builds plugin and skill ZIPs plus SHA256SUMS.txt from an exported tree.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeZip } from './zip.mjs';
import { UPLOAD_CAPABLE_SKILLS, discover, pluginZipName, skillZipName, walkFiles } from './common.mjs';

/** ZIP entries for dir, nested under rootName/ (rootName/ itself is an explicit entry). */
export function entriesForDir(dir, rootName) {
  const { files, symlinks } = walkFiles(dir);
  if (symlinks.length) throw new Error(`symlinks are not supported in packages: ${symlinks.join(', ')}`);
  const entries = [{ name: `${rootName}/`, dir: true }];
  const dirs = new Set();
  for (const rel of files) {
    const parts = rel.split('/');
    for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/'));
    const mode = statSync(join(dir, rel)).mode & 0o111 ? 0o755 : 0o644;
    entries.push({ name: `${rootName}/${rel}`, data: readFileSync(join(dir, rel)), mode });
  }
  for (const d of dirs) entries.push({ name: `${rootName}/${d}/`, dir: true });
  return entries;
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Refuses an --out dir that holds anything other than earlier build output; clears that output. */
export function prepareOutDir(out) {
  if (!existsSync(out)) { mkdirSync(out, { recursive: true }); return; }
  if (!lstatSync(out).isDirectory()) throw new Error(`--out ${out} is not a directory`);
  const names = readdirSync(out);
  const foreign = names.filter((n) => !/\.zip$/.test(n) && n !== 'SHA256SUMS.txt');
  if (foreign.length) throw new Error(`--out ${out} holds files that are not build output: ${foreign.join(', ')}`);
  for (const n of names) rmSync(join(out, n));
}

/**
 * Builds every ZIP from treeRoot (a directory containing plugins/).
 * Returns [{ file, sha256, kind }] sorted by file name.
 */
export function buildFromTree(treeRoot, out, { mtime }) {
  const { plugins, skills } = discover(treeRoot);
  if (!plugins.length) throw new Error('no plugins found under plugins/');
  prepareOutDir(out);
  const results = [];
  const emit = (file, kind, entries) => {
    const buf = writeZip(entries, { mtime });
    writeFileSync(join(out, file), buf);
    results.push({ file, kind, sha256: sha256(buf), bytes: buf.length });
  };
  for (const p of plugins) emit(pluginZipName(p), 'plugin', entriesForDir(p.path, p.name));
  for (const name of UPLOAD_CAPABLE_SKILLS) {
    const matches = skills.filter((s) => s.skill === name);
    if (matches.length !== 1) throw new Error(`upload-capable skill "${name}" found ${matches.length} times (expected 1)`);
    const s = matches[0];
    if (!s.version) throw new Error(`skill ${name}: SKILL.md has no metadata.version`);
    emit(skillZipName(s), 'skill', entriesForDir(s.path, s.skill));
  }
  results.sort((a, b) => (a.file < b.file ? -1 : 1));
  writeFileSync(join(out, 'SHA256SUMS.txt'), results.map((r) => `${r.sha256}  ${r.file}`).join('\n') + '\n');
  return results;
}
