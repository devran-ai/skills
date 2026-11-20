// Synthetic fixture helpers shared by the packaging tests (no real plugin content).
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const FIXED_DATE = new Date('2026-01-02T03:04:06Z');

export function tempDir(prefix = 'devran-test-') {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function cleanup(dir) {
  rmSync(dir, { recursive: true, force: true });
}

export function put(root, rel, content = 'x\n', mode) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  if (mode !== undefined) chmodSync(p, mode);
  return p;
}

export const skillMd = (name, version, extraKey = '') =>
  `---\nname: ${name}\ndescription: Test skill ${name}.\nlicense: Apache-2.0\nmetadata:\n  version: "${version}"\n  release: "LTS"\n${extraKey}---\n\n# ${name}\n`;

export const CATALOG_URL = 'https://github.com/devran-ai/skills.git';

/** Writes .claude-plugin/marketplace.json for the given [name, version] pairs, in the shape the catalog rule expects. */
export function putCatalog(root, plugins, mutate = (c) => c) {
  const catalog = {
    name: 'devran',
    owner: { name: 'Test' },
    plugins: plugins.map(([name, version]) => ({
      name, description: name, source: { source: 'git-subdir', url: CATALOG_URL, path: `plugins/${name}`, ref: `${name}--v${version}` },
    })),
  };
  put(root, '.claude-plugin/marketplace.json', JSON.stringify(mutate(catalog), null, 2) + '\n');
}

/** A tree root with plugins/ holding three plugins that cover every packaging case, plus its catalog. */
export function makeTree(root, { notice = true, catalog = true } = {}) {
  const versions = [];
  const plugin = (dir, version) => {
    versions.push([dir, version]);
    put(root, `plugins/${dir}/.claude-plugin/plugin.json`, JSON.stringify({ name: dir, version }) + '\n');
    put(root, `plugins/${dir}/README.md`, `# ${dir}\n`);
    put(root, `plugins/${dir}/LICENSE.txt`, 'license\n');
    if (notice) put(root, `plugins/${dir}/NOTICE.txt`, 'notice\n');
  };
  const skill = (pluginDir, name, version, extra = '') => {
    const base = `plugins/${pluginDir}/skills/${name}`;
    put(root, `${base}/SKILL.md`, skillMd(name, version, extra));
    put(root, `${base}/LICENSE.txt`, 'license\n');
    put(root, `${base}/NOTICE.txt`, 'notice\n');
  };
  plugin('alpha-companion', '1.2.3');
  skill('alpha-companion', 'model-testing', '2.0.0');
  put(root, 'plugins/alpha-companion/skills/model-testing/references/a.md', 'a\n');
  skill('alpha-companion', 'casework', '3.0.0');
  put(root, 'plugins/alpha-companion/scripts/run.sh', '#!/bin/sh\necho hi\n', 0o755);
  plugin('beta-content', '0.1.0');
  skill('beta-content', 'author-voice', '2.0.1');
  skill('beta-content', 'wiki-pages', '1.2.1');
  plugin('aidd-orchestrator', '1.0.0');
  skill('aidd-orchestrator', 'aidd-orchestrator', '1.3.1', 'argument-hint: "[setup]"\ndisable-model-invocation: true\n');
  if (catalog) putCatalog(root, versions);
  return root;
}
