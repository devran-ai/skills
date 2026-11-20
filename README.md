# Devran skills

Agent skills and Claude Code plugins, distributed as a Claude Code marketplace named `devran`.

Status: private, in preparation, not yet released. The catalog (`.claude-plugin/marketplace.json`) becomes installable after the first promoted release: its `ref` tags do not exist yet and its entries carry no `sha` until the promotion change adds them (see `docs/packaging.md`).

## Plugins

| Plugin | What it does |
|---|---|
| `casework` | Designs, builds and tests applications on Pega Platform™ and Pega Infinity™ through Pega's Infinity Authoring plugin. |
| `model-testing` | Works with Tricentis Tosca: failure analysis, TestCases, TCPs and ExecutionLists through Tosca Commander. |
| `test-port` | Migrates Tricentis Tosca tests to Playwright Test (TypeScript) and proves each migrated test. |
| `wiki-pages` | Writes, updates and reviews pages for Confluence and other wikis. |
| `author-voice` | Drafts and reviews posts, articles and replies in your own voice; never publishes. |
| `aidd-orchestrator` | Turns a Claude Code session into an AI-driven-development orchestrator (subagents, tests, independent review). |

## Licence

Apache License 2.0 (`LICENSE.txt`). Attribution and third-party notices: `NOTICE.txt` (repository) and `NOTICE.txt` in every plugin.

## Not affiliated

This is an independent project. It is not affiliated with, endorsed by or sponsored by Anthropic, Pegasystems Inc., Tricentis GmbH, Microsoft Corporation or Atlassian. Product and company names are used only to describe compatibility. Claude and Claude Code are trademarks of Anthropic; Pega, Pegasystems, Pega Platform and Pega Infinity are trademarks or registered trademarks of Pegasystems Inc.; Tricentis and Tosca are trademarks or registered trademarks of Tricentis GmbH; Playwright and Microsoft are trademarks of Microsoft Corporation; Confluence and Atlassian are trademarks or registered trademarks of Atlassian. All other trademarks are the property of their respective owners.
