# wiki-pages

Claude Code plugin for Confluence and other wikis: it ships the `wiki-pages` skill (version 1.2.2).

The skill writes, updates and reviews wiki pages (runbooks, how-tos, knowledge articles) and prepares them for publication. Dutch by default. Publishing needs a Confluence connector or API access and the requester's explicit consent.

## Install
Install from the `devran` marketplace: `claude plugin marketplace add devran-ai/skills`, then `claude plugin install wiki-pages@devran`. The catalog becomes installable with the first promoted release; until then nothing is released.

## Use
Start requests with `/wiki-pages:wiki-pages`, for example `/wiki-pages:wiki-pages help`. `help` lists the three modes (write, review, chain) with an example request each. See `skills/wiki-pages/SKILL.md` for details.

## Contents
- `skills/wiki-pages/`: the `wiki-pages` skill, identical to the skill ZIP built from the same commit.

Maintenance window (best effort): LTS line skill 1.2.x, 12 months from 2026-11-17; plugin 1.0.0. Patch releases carry fixes only.

## Licence and attribution
Apache License 2.0 (`LICENSE.txt`, `NOTICE.txt`). Not affiliated with, endorsed by or sponsored by Atlassian Pty Ltd or Anthropic, PBC. Confluence and Atlassian are trademarks or registered trademarks of Atlassian Pty Ltd; Claude and Claude Code are trademarks of Anthropic, PBC. The names are used only to describe compatibility.
