# Changelog

## 1.2.3 LTS - 2026-11-21
- Documentation: claude.ai upload steps updated to the Plugins page (observed 2026-11-21). No behaviour change.

## 1.2.2 LTS - 2026-11-20
- NOTICE.txt: non-affiliation statement and trademark attribution, so the standalone skill ZIP carries them too. No behaviour change.
- Renamed from `confluence-content` (trademark-free name; no functional change): SKILL.md `name` is `wiki-pages`, the command is `/wiki-pages` and the zip is `wiki-pages-v1.2.2-lts.zip`. A skill uploaded under the old name is not replaced: remove the earlier `confluence-content` skill first.
- Attribution: `NOTICE.txt` names Devran as maintainer.
- SKILL.md heading renamed from "Confluence content" to "Wiki pages". `metadata.reviewed` is now 2026-11-20. No behaviour change.
- INSTALL.md rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload where offered); the instructions for the earlier private installer packages are removed, and a short upgrade note points to `docs/migration.md`.

## 1.2.1 LTS - 2026-11-19
- Documentation: claude.ai menu paths updated to Anthropic's Help Center (checked 2026-11-19): upload with Customize > Skills, "+", "+ Create skill", "Upload a skill"; code execution is "Code execution and file creation"; on Team and Enterprise an owner enables it in Organization settings > Plugins & skills, Policy tab. No behaviour change.

## 1.2.0 LTS - 2026-11-17
- Install command names the right zip (1.1.6 named an older one); Windows install added.
- Code block language: Data Center lists `bash`, not `Shell`; check the target's language list.
- Wiki markup only for Data Center (Confluence Cloud retired the legacy editor in April 2026).
- Paste-ready fallback labels are marked as Dutch-page labels, with English equivalents.
- Publishing: the Atlassian Rovo MCP server (Cloud) is named, with what to check before the first write; Data Center gets paste-ready content or REST. REST v2 draft facts re-checked against Atlassian's OpenAPI spec.
- Plain-language B1 guidance for Dutch pages with a broad audience; neutral sentence-case example.
- One publication rule (consent plus a connector) in SKILL.md and output.md; help, setup and language rules split into bullets; the description says when to use the skill.
- Removed references to older private skills and internal test-run names.

## 1.1.6 LTS - 2026-11-04
- Sparse-source review covers every factual claim, including the opening, audience, prerequisites and company policy; a title-only opening is allowed when the notes give no further context; general knowledge may explain a term but never establishes an organisation-specific requirement (writing.md, output.md).

## 1.1.5 LTS - 2026-11-04
- Sparse-source workflow (writing.md, Sparse sources): list what the source supports before drafting, draft only from that list, and compare every numbered step, operational claim and process heading with it before returning the page; unsupported items are removed or become neutral `[OPEN-xx]` questions; a handover assumption shown in the page as a fact or instruction is revised first. Worked example included; self-check in output.md updated.

## 1.1.4 LTS - 2026-11-04
- Dutch conventions apply whenever the resolved page language is Dutch, by default or explicitly requested; an explicitly requested other language is used from the first response with its own conventions.

## 1.1.3 LTS - 2026-11-04
- Page language resolved once per task (new brief field): Dutch (nl-NL) by default, or the explicitly requested language from the first response, for the title, body, draft panel, `[OPEN-xx]` text, version comment and page replacement text. writing.md, output.md and review.md no longer require Dutch unconditionally; Dutch examples are marked as examples for Dutch pages.
- Self-check aligned with the source rule: no factual claim or instruction in the page body without a source; unsupported steps, form fields, approvals, notification or escalation paths and duration start or end points are left out or marked `[OPEN-xx]`; a handover assumption never justifies them. A short note gives a short page.

## 1.1.2 LTS - 2026-11-04
- Source rule: steps, form fields, approvals, escalation paths and the start point of a duration that the source does not state are never written in the page body as fact or instruction; they become `[OPEN-xx]` items. A handover note about an assumption does not make such a statement acceptable.

## 1.1.1 LTS - 2026-11-04
- Description: Confluence and wiki pages in any requested language, Dutch (nl-NL) by default, so a request for a page in another language can load the skill automatically. Before, a request for an English page could fail to load the skill.
- Behaviour after the skill is loaded is unchanged.

## 1.1.0 LTS - 2026-11-04
- Publication: on Confluence Cloud a new page is published unless created as a draft; a restricted page is created as a draft, restricted and read back before the consent to publish; otherwise paste-ready content.
- An explicitly named page language applies from the first request and is reviewed against that language's conventions.
- Cloud: a page can start as private. An update with an open or undetectable draft is not sent through the API; the change is delivered for the editor instead. Notification wording follows the product.
- All skill instructions are now in English; the product stays professional Dutch (nl-NL) pages.
- Language split: page content, `[OPEN-xx]` placeholders, the draft panel, version comments and replacement text in findings are Dutch; replies, briefs, handover notes, revision logs, status reports and review reports are English unless the requester explicitly asks for another language.
- Fixed English verdict labels: PUBLICATION-READY (was PUBLICATIEGEREED), PUBLICATION-READY AFTER MINOR CORRECTIONS (PUBLICATIEGEREED NA KLEINE CORRECTIES), REVISION REQUIRED (HERZIENING VEREIST), INSUFFICIENTLY VERIFIABLE (ONVOLDOENDE VERIFIEERBAAR); the "te valideren" label is now "to be validated".
- English mode names (Write, Review, Chain), review depths (Quick, Standard, Full) and statuses (draft ready, content reviewed, ready to publish, published); Atlassian's own terms when talking about Confluence. Rules, thresholds, weights and ID schemes are unchanged.

## 1.0.0 LTS - 2026-11-04
Long-term support release for sharing. Merges confluence-content-creator, confluence-content-reviewer and confluence-content-orchestrator into one skill. Remove those three before uploading this one: a different name does not replace them.

- Three modes behind one entry point: write or update a page, review it independently, or run the full chain from brief to publication.
- Professional Dutch (nl-NL) pages: Woordenlijst spelling, sentence-case headings, nl-NL dates, numbers and times, one form of address, native Confluence structure and accessible tables.
- Review in six rounds with P0-P3 findings, stable CF IDs, a weighted score with verification coverage and a fixed verdict order; an independent subagent gets the review rules explicitly, otherwise a labelled self-review.
- At most two revision rounds; disputed findings go to the content owner. Publishing only with explicit consent, page restrictions at creation, version checks on updates.
- Licensed under the Apache License 2.0 (`LICENSE.txt`); attribution in `NOTICE.txt`. Sharing conditions in `INSTALL.md`.
