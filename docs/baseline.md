# Baseline of imported plugins

This document records what each plugin under `plugins/` was imported from, so the import can be re-verified with `scripts/manifest.mjs`. The shipped release packages are the baseline; the plugin trees are byte-identical to them except for the intended differences listed below.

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

Only `tosca-to-playwright` differs from its shipped tree:

1. `templates/pega/tests/framework/fixtures/.gitkeep` (empty file added). Git cannot store an empty directory, and the shipped tree contains one at `templates/pega/tests/framework/fixtures/`.
2. `scripts/lib/bdd.mjs`: in the comment on line 17, the lab-specific property-name example is replaced by `"APP_DateOfBirth"`. Privacy: the original example used a lab-specific property prefix. Comment only; no code change. The version bump for this change is made separately.

The two wrapper plugins (`aidd-orchestrator`, `confluence-content`) keep their skills byte-identical to the shipped skill ZIPs.
