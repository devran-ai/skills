// Synthetic tree for the installer tests: five plugins (four upload-capable skills plus aidd-orchestrator),
// their CHANGELOGs, a catalog and a small installers/ folder with every source the builder reads.
import { cleanup, put, putCatalog, skillMd, tempDir } from './fixtures.mjs';
import { join } from 'node:path';

export const PLUGINS = [
  ['aidd-orchestrator', '1.0.1', '1.3.2'],
  ['author-voice', '2.0.3', '2.0.3'],
  ['casework', '1.0.8', '4.1.6'],
  ['model-testing', '1.0.5', '2.1.4'],
  ['wiki-pages', '1.0.1', '1.2.3'],
];
export const NAMES = PLUGINS.map((p) => p[0]);

const guide = (name) => `{{#if combined,single}}
# ${name}: User Guide ({{skill_version}} LTS, plugin {{version}})
{{/if}}
{{#if skill}}
# ${name}: User Guide ({{skill_version}} LTS)
{{/if}}

Start with \`{{cmd}}\`.
{{#if combined}}
Installed with devran-install.
{{/if}}
{{#if single}}
Installed with ${name}-install.
{{/if}}
{{#if skill}}
Upload \`{{skill_zip}}\`.
{{/if}}
`;

const DEVRAN_GUIDE = `# Devran guide
{{#if combined}}
Combined: casework {{version:casework}}.
{{/if}}
{{#if skill}}
Skills: {{skill_zip:casework}} and {{skill_version:wiki-pages}}.
{{/if}}
`;

const README_PLUGIN = `START {{plugin}} {{version}} {{cmd}}
{{summary}}
Claude Code {{claude_min}} or later.
{{#if has_requirements}}
{{requirements}}
{{/if}}
{{#if !standalone}}
Plugins: {{plugin_list}}
{{/if}}
{{#if earlier}}
Earlier: {{earlier}}
{{/if}}
{{#if skill_zip}}
Skill ZIP {{skill_zip}}
{{/if}}
{{#if !skill_zip}}
No skill ZIP.
{{/if}}
`;

const README_COMBINED = `START combined
{{plugin_table}}
`;

/** Writes the installers/ sources into root. `names` are the plugin names the scripts list. */
export function putInstallerSources(root, names = NAMES) {
  const list = names.join(' ');
  put(root, 'installers/install.sh', `#!/bin/bash\n# installer\nALL="${list}"\necho install\n`, 0o755);
  put(root, 'installers/install-mac.command', '#!/bin/bash\nbash "$(dirname "$0")/install.sh" "$@"\n', 0o755);
  put(root, 'installers/install.ps1', `# installer\n$all = @(${names.map((n) => `'${n}'`).join(', ')})\nWrite-Host install\n`);
  put(root, 'installers/install-windows.cmd', '@echo off\nrem launcher\npowershell -File "%~dp0install.ps1" %*\npause\n');
  const data = {};
  for (const n of names) {
    data[n] = {
      summary: `Summary of ${n}`, earlier: n === 'casework' ? 'pega-companion' : null, claude_min: n === 'aidd-orchestrator' ? '2.1.292' : '2.1.215',
      requirements: n === 'casework' ? ['Pega plugin needed.', 'Second line.'] : [],
    };
  }
  put(root, 'installers/packages.json', JSON.stringify(data, null, 2) + '\n');
  put(root, 'installers/readme/start-here.txt', 'START HERE\n');
  put(root, 'installers/readme/combined.txt', README_COMBINED);
  put(root, 'installers/readme/plugin.txt', README_PLUGIN);
  put(root, 'installers/guides/devran-user-guide.md', DEVRAN_GUIDE);
  for (const n of names) put(root, `installers/guides/${n}-user-guide.md`, guide(n));
}

/** A complete tree: plugins, CHANGELOGs, catalog and installers/. Returns the root. */
export function makeInstallerTree(root) {
  const catalog = [];
  for (const [name, version, skillVersion] of PLUGINS) {
    catalog.push([name, version]);
    put(root, `plugins/${name}/.claude-plugin/plugin.json`, JSON.stringify({ name, version }) + '\n');
    put(root, `plugins/${name}/README.md`, `# ${name}\n`);
    put(root, `plugins/${name}/LICENSE.txt`, 'license\n');
    put(root, `plugins/${name}/NOTICE.txt`, 'notice\n');
    put(root, `plugins/${name}/CHANGELOG.md`, `# Changelog: ${name}\n\n## ${version} LTS - 2026-01-02\n- change of ${name}\n`);
    const extra = name === 'aidd-orchestrator' ? 'argument-hint: "[setup]"\n' : '';
    put(root, `plugins/${name}/skills/${name}/SKILL.md`, skillMd(name, skillVersion, extra));
    put(root, `plugins/${name}/skills/${name}/LICENSE.txt`, 'license\n');
    put(root, `plugins/${name}/skills/${name}/NOTICE.txt`, 'notice\n');
  }
  putCatalog(root, catalog);
  putInstallerSources(root);
  return root;
}

export { cleanup, join, tempDir };
