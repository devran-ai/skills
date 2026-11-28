// Shared helpers for the packaging scripts (Node stdlib only).
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Skills that claude.ai / API uploads accept; each gets its own skill ZIP.
// aidd-orchestrator is Claude Code only and is deliberately NOT in this list.
export const UPLOAD_CAPABLE_SKILLS = ['casework', 'model-testing', 'author-voice', 'wiki-pages'];
export const CLAUDE_CODE_ONLY_SKILLS = ['aidd-orchestrator', 'production-readiness'];
export const MARKETPLACE_NAME = 'devran';
export const DEFAULT_CHILD_TIMEOUT_MS = 120_000;

/** Bad input to a script itself (a CLI exits 2), as opposed to a failed check or build (exit 1). */
export class UsageError extends Error {}

/** Runs a command without a shell; every child gets a timeout. */
export function run(cmd, args, { cwd, env, input, timeout = DEFAULT_CHILD_TIMEOUT_MS } = {}) {
  const r = spawnSync(cmd, args, {
    cwd, input: typeof input === 'string' ? Buffer.from(input) : input, timeout,
    env: env ? { ...process.env, ...env } : process.env,
    encoding: 'buffer',
    maxBuffer: 256 * 1024 * 1024,
  });
  const stdout = r.stdout ? r.stdout.toString('utf8') : '';
  const stderr = r.stderr ? r.stderr.toString('utf8') : '';
  return {
    status: r.status, signal: r.signal, stdout, stderr,
    error: r.error,
    timedOut: Boolean(r.error && r.error.code === 'ETIMEDOUT'),
  };
}

/**
 * Extracts a tar file into destDir (created if missing). The archive goes in on stdin and tar runs inside
 * destDir, so no absolute path reaches tar: Git for Windows' GNU tar reads `C:\...` as a remote host.
 */
export function extractTar(tarFile, destDir) {
  mkdirSync(destDir, { recursive: true });
  const x = run('tar', ['-xf', '-'], { cwd: destDir, input: readFileSync(tarFile) });
  if (x.status !== 0) throw new Error(`tar extract failed: ${(x.stderr || String(x.error ?? '')).trim()}`);
}

// Settings that make git commit and tag independent of the caller's git config (signing, identity).
const GIT_ISOLATION = ['-c', 'commit.gpgsign=false', '-c', 'tag.gpgSign=false'];
const gitIdentity = (who) => ['-c', `user.name=${who}`, '-c', `user.email=${who}@example.invalid`];

/**
 * Annotated tag `<plugin>--v<version>` at sha, inside a throwaway clone. Signing is off and the identity is
 * explicit, so a global `tag.gpgSign` or a missing user.name cannot change the outcome.
 */
export function tagPlugin(clone, plugin, sha, who) {
  return git(clone, [...GIT_ISOLATION, ...gitIdentity(who), 'tag', '-a', '-m', `${plugin.name} ${plugin.version}`, `${plugin.name}--v${plugin.version}`, sha]);
}

/** Commits everything under a repo with signing off and an explicit identity (test fixtures). Returns the commit sha. */
export function commitAll(repo, message, who = 'fixture') {
  const opts = { timeout: 30_000 };
  git(repo, [...GIT_ISOLATION, ...gitIdentity(who), 'add', '.'], opts);
  git(repo, [...GIT_ISOLATION, ...gitIdentity(who), 'commit', '-q', '-m', message], opts);
  return git(repo, ['rev-parse', 'HEAD'], opts).stdout.trim();
}

export function git(repo, args, opts = {}) {
  const r = run('git', ['-C', repo, '-c', 'core.autocrlf=false', ...args], opts);
  if (r.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed (exit ${r.status}${r.timedOut ? ', timed out' : ''}): ${r.stderr.trim()}`);
  }
  return r;
}

/** Sorted directory names directly under dir (no files). */
export function listDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => lstatSync(join(dir, n)).isDirectory()).sort();
}

/** All files under root as relative POSIX paths, sorted. Symlinks are reported separately. */
export function walkFiles(root) {
  const files = [];
  const symlinks = [];
  const walk = (abs, rel) => {
    for (const name of readdirSync(abs).sort()) {
      const a = join(abs, name);
      const r = rel ? `${rel}/${name}` : name;
      const st = lstatSync(a);
      if (st.isSymbolicLink()) symlinks.push(r);
      else if (st.isDirectory()) walk(a, r);
      else if (st.isFile()) files.push(r);
    }
  };
  if (existsSync(root)) walk(root, '');
  return { files, symlinks };
}

/** Returns the top-level keys of a SKILL.md YAML frontmatter and metadata.version. */
export function parseFrontmatter(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') return { keys: [], version: null, error: 'no frontmatter' };
  const end = lines.indexOf('---', 1);
  if (end < 0) return { keys: [], version: null, error: 'unterminated frontmatter' };
  const keys = [];
  let version = null;
  let inMetadata = false;
  for (const line of lines.slice(1, end)) {
    const top = /^([A-Za-z0-9_-]+):/.exec(line);
    if (top) {
      keys.push(top[1]);
      inMetadata = top[1] === 'metadata';
    } else if (inMetadata) {
      const v = /^\s+version:\s*"?([^"\s#]+)"?\s*$/.exec(line);
      if (v) version = v[1];
    }
  }
  return { keys, version, error: null };
}

/**
 * Discovers plugins and skills in a tree that holds a plugins/ directory.
 * Returns { plugins: [{ dir, name, version, path, manifest }], skills: [{ skill, plugin, version, path }] }.
 */
export function discover(treeRoot) {
  const pluginsDir = join(treeRoot, 'plugins');
  const plugins = [];
  const skills = [];
  for (const dir of listDirs(pluginsDir)) {
    const path = join(pluginsDir, dir);
    const manifestPath = join(path, '.claude-plugin', 'plugin.json');
    if (!existsSync(manifestPath)) throw new Error(`plugins/${dir}: missing .claude-plugin/plugin.json`);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (manifest.name !== dir) throw new Error(`plugins/${dir}: plugin.json name "${manifest.name}" differs from the folder name`);
    if (!/^\d+\.\d+\.\d+([-+][0-9A-Za-z.-]+)?$/.test(manifest.version ?? '')) {
      throw new Error(`plugins/${dir}: plugin.json version "${manifest.version}" is not semver`);
    }
    plugins.push({ dir, name: manifest.name, version: manifest.version, path, manifest });
    for (const skill of listDirs(join(path, 'skills'))) {
      const skillPath = join(path, 'skills', skill);
      const skillMd = join(skillPath, 'SKILL.md');
      const version = existsSync(skillMd) ? parseFrontmatter(readFileSync(skillMd, 'utf8')).version : null;
      skills.push({ skill, plugin: dir, version, path: skillPath });
    }
  }
  return { plugins, skills };
}

export const pluginZipName = (p) => `${p.name}-${p.version}.zip`;
export const skillZipName = (s) => `${s.skill}-v${s.version}-lts.zip`;

/** Parses "--key value" / "--flag" arguments; repeatable keys collect into arrays. */
export function parseArgs(argv, spec) {
  const out = {};
  for (const [k, def] of Object.entries(spec)) out[k] = def.multi ? [] : def.default;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const def = a.startsWith('--') ? spec[a.slice(2)] : undefined;
    if (!def) throw new UsageError(`unknown argument ${a}`);
    const key = a.slice(2);
    if (def.flag) { out[key] = true; continue; }
    if (i + 1 >= argv.length) throw new UsageError(`${a} needs a value`);
    const val = argv[++i];
    if (def.multi) out[key].push(val); else out[key] = val;
  }
  return out;
}
