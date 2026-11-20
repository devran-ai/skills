# Baseline of imported plugins

This document records what each plugin under `plugins/` was imported from, so the import can be re-verified with `scripts/manifest.mjs`. The shipped release packages are the baseline; the plugin trees were byte-identical to them at import, except for the intended differences listed below. The plugins were then renamed (section "Rename to trademark-free names" below), so a comparison with the old ZIPs now shows those changes too.

The companion and migration plugin trees contain only the inner plugin folder. The old `qa-*` marketplace wrapper and its `guides/` folder from the release ZIPs are not imported.

Verify a plugin against an unzipped release package:

```
node scripts/manifest.mjs --compare <unzipped-inner-plugin-dir> plugins/<plugin>
```

| Plugin | Shipped ZIP | Version | SHA-256 of ZIP |
|---|---|---|---|
| pega-companion | pega-companion-1.0.4.zip | 1.0.4 | 2214b466a8910b29455c6b39e4daa29e78184c0445f3bbe367547653da566aa3 |
| tosca-companion | tosca-companion-1.0.3.zip | 1.0.3 | f6964d04a71f8cee5826d32e51d470b19ded0e3883b397be0876d083413ab526 |
| author-voice-companion | author-voice-companion-2.0.1.zip | 2.0.1 | 9e35527127137e103c69bbe82023ab689b644e9cc4ff8fa973bc940354995083 |
| tosca-to-playwright | tosca-to-playwright-1.0.1.zip | 1.0.1 | 1da60e5fb11d41768a03ec0f2ec33cd5cb085588581480125ff3a490804f4222 |
| aidd-orchestrator (skill) | aidd-orchestrator-v1.3.1-lts.zip | 1.3.1 | ec4ecb63027d7b703801cec0681a178dda7a16bf9cfcc3603cb39c003ec711b7 |
| confluence-content (skill) | confluence-content-v1.2.1-lts.zip | 1.2.1 | 9d4fedace95361e486a7950e60419cadfa5868a440c1a77cd29afc0891ac6eec |

## Import sources

- **pega-companion**: ZIP `pega-companion-1.0.4.zip`, inner folder `qa-pega/pega-companion/` -> `plugins/pega-companion/`.
- **tosca-companion**: ZIP `tosca-companion-1.0.3.zip`, inner folder `qa-tosca/tosca-companion/` -> `plugins/tosca-companion/`.
- **author-voice-companion**: ZIP `author-voice-companion-2.0.1.zip`, inner folder `qa-author-voice/author-voice-companion/` -> `plugins/author-voice-companion/`.
- **tosca-to-playwright**: ZIP `tosca-to-playwright-1.0.1.zip`, inner folder `qa-migration/tosca-to-playwright/` -> `plugins/tosca-to-playwright/`.
- **aidd-orchestrator**: new plugin wrapper, version 1.0.0. The skill folder `aidd-orchestrator/` from ZIP `aidd-orchestrator-v1.3.1-lts.zip` is copied unchanged to `plugins/aidd-orchestrator/skills/aidd-orchestrator/`. The nine agent files from the skill's `assets/agents/` are copied byte-identical to `plugins/aidd-orchestrator/agents/`. Wrapper files (`.claude-plugin/plugin.json`, `README.md`, `CHANGELOG.md`) are new; `LICENSE.txt` is copied from the skill.
- **confluence-content**: new plugin wrapper, version 1.0.0. The skill folder `confluence-content/` from ZIP `confluence-content-v1.2.1-lts.zip` is copied unchanged to `plugins/confluence-content/skills/confluence-content/`. Wrapper files are new; `LICENSE.txt` is copied from the skill.

## Intended differences from the shipped trees

Before the rename, only `tosca-to-playwright` differed from its shipped tree:

1. `templates/pega/tests/framework/fixtures/.gitkeep` (empty file added). Git cannot store an empty directory, and the shipped tree contains one at `templates/pega/tests/framework/fixtures/`.
2. `scripts/lib/bdd.mjs`: in the comment on line 17, the lab-specific property-name example is replaced by `"APP_DateOfBirth"`. Privacy: the original example used a lab-specific property prefix. Comment only; no code change.

Before the rename, the two wrapper plugins (`aidd-orchestrator`, `confluence-content`) kept their skills byte-identical to the shipped skill ZIPs. See the rename section below for what the rename changed.

## Rename to trademark-free names (2026-11-20)

The names in the tables above are the names as shipped and imported (history). The rename changed the plugins and skills so that no plugin, skill, folder or command name contains a third-party mark. The plugin folder and the plugin `name` are equal (enforced by `scripts/lib/common.mjs`).

| Imported as (plugin / skill) | Now (plugin = folder / skill folder and `name`) | Plugin version | Skill version | Command |
|---|---|---|---|---|
| pega-companion 1.0.4 / pega 4.1.2 | casework / casework | 1.0.5 | 4.1.3 | `/casework:casework` |
| tosca-companion 1.0.3 / tosca 2.1.2 | model-testing / model-testing | 1.0.4 | 2.1.3 | `/model-testing:model-testing` |
| tosca-to-playwright 1.0.1 / migrate 1.0.1 | test-port / migrate (unchanged) | 1.0.2 | 1.0.2 | `/test-port:migrate` |
| confluence-content (skill 1.2.1, wrapper 1.0.0 never released) / confluence-content 1.2.1 | wiki-pages / wiki-pages | 1.0.0 | 1.2.2 | `/wiki-pages:wiki-pages` |
| author-voice-companion 2.0.1 / author-voice 2.0.1 | author-voice / author-voice (unchanged) | 2.0.2 | 2.0.2 | `/author-voice:author-voice` |
| aidd-orchestrator (wrapper 1.0.0) / aidd-orchestrator 1.3.1 | aidd-orchestrator / aidd-orchestrator (both unchanged) | 1.0.1 | 1.3.2 | `/aidd-orchestrator:aidd-orchestrator` |

Besides the rename, the same change added `NOTICE.txt` to the repository root and to every plugin root, changed the author string to "Devran", and added `repository` and `homepage` to every `plugin.json`. The skill `NOTICE.txt` files say "Maintained by Devran" (this is why the author-voice and aidd-orchestrator skills get a patch version although their behaviour is unchanged). Inside `test-port`, the plugin name in generated file headers and the CLI banner is now `test-port`. Because of these changes the plugin trees no longer match the shipped ZIPs byte for byte; the SHA-256 values above identify what was imported, not what is built now.

### Exception: descriptive internal paths

Internal template and generated-project paths such as `plugins/test-port/templates/pega/`, `src/pega/` and `src/tosca/` keep their descriptive names. Renaming them would change the layout of already generated projects. They are paths inside templates and generated code, not product, plugin, skill, agent or command names, so the naming rule of the rename does not apply to them. The same holds for the vendor-term identifiers inside those projects (for example the `tosca:check` npm scripts).

### Exception: internal identifiers of `test-port`

The CLI name `t2p` (`plugins/test-port/scripts/t2p.mjs` and the `t2p <command>` calls in the skill and the generated projects), the `T2P_*` environment variables (for example `T2P_SECRET_STEP_PASSWORD`, `T2P_MUTANT` and `T2P_SHARD`) and the `.t2p-new` files that regeneration writes next to edited files are internal identifiers. They are kept for compatibility with projects that were already generated with the plugin, which refer to them. They are not product, plugin, skill, agent or command names: the plugin is `test-port` and its command is `/test-port:migrate`.
