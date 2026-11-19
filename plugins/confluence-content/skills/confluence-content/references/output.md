# Output, handover and revision

## Contents
- Output format
- Updating an existing page
- Self-check before delivery
- Deliverables
- Revision after review
- Publication

## Output format
Choose from the brief. If nothing is specified, deliver paste-ready text.

1. **Paste-ready text (default):** Markdown with `##` for H2 and `###` for H3. Do not use `#`, because the page title belongs in Confluence's title field. For panels, use the text fallback from the table in writing.md (Confluence features). Include a conversion list in the handover with the elements that must be converted or checked by hand after pasting. Do not claim that Markdown automatically produces an identical Confluence layout.
2. **Confluence storage format (XHTML):** only when the page is created through the API or a connector and the available macros are known. Deliver valid XHTML with closed tags and escaped special characters. Example:

```xml
<h2>Voorwaarden</h2>
<ac:structured-macro ac:name="warning">
  <ac:rich-text-body><p>Maak eerst een back-up van de configuratie.</p></ac:rich-text-body>
</ac:structured-macro>
<ac:structured-macro ac:name="code">
  <ac:parameter ac:name="language">bash</ac:parameter>
  <ac:plain-text-body><![CDATA[kubectl get pods -n {namespace}]]></ac:plain-text-body>
</ac:structured-macro>
```

   Check the code block's language value per environment (for example, the Data Center Code Block macro lists `bash`, not `shell`; confirm the value in the target instance's language list).

3. **Wiki markup:** Data Center only, on explicit request. Confluence Cloud has no legacy editor since April 2026: use storage format or paste-ready content.

## Updating an existing page
- Read the current version in full before changing anything, and establish what changes and why.
- Keep the title, labels, structure and headings unless changing them is the task. A changed heading breaks anchors that other pages link to; report such a change in the handover.
- Do not remove content without a reason. Make outdated information recognisable and point to the source that replaces it.
- Deliver the full updated page plus a change summary: section, briefly what it said, briefly what it says now, reason, source.
- Propose a one-sentence version comment in the page language (the note on what changed, entered when saving).

## Self-check before delivery
Go through this list and report in the handover what you checked:
- Within about 30 seconds, the opening makes clear what the page is about, who it is for, and what the reader must do.
- No H1 in the body, no repeated title, no skipped heading levels, no bold fake headings.
- Every factual claim and instruction in the page body traces back to a source. An unsupported step, form field, approval, notification or escalation path, or start or end point of a duration is left out or shown as a clearly marked `[OPEN-xx]` item; an assumption listed in the handover never justifies a factual statement or instruction in the body.
- The page is proportionate to the source: a short note gives a short page, with no sections added only to fill a template.
- Sparse sources (writing.md): every factual claim, including the opening, audience, prerequisites and policy, and every numbered step and process heading matches the list of what the source supports; anything else is removed or is a neutral `[OPEN-xx]` question; general knowledge only explains terms and never sets an organisation-specific requirement; a title-only opening is fine when the notes give no further context; no handover assumption appears in the page as a fact or instruction.
- No invented URLs, names, owners, dates, standards or measurements.
- Terms are consistent; abbreviations are explained at first use.
- Steps: one action per step, an expected result, a warning before the risky step.
- No sensitive data.
- Every `[OPEN-xx]` also appears in the handover.
- Conventions of the page language (for Dutch: sentence-case headings, nl-NL date and number notation); one form of address.
- Link texts are descriptive.

Do not claim checks of rendering, links, macros or permissions if you have not seen the rendered page.

## Deliverables
Deliver two clearly separated parts.

**A. PAGE CONTENT**
The proposed page title, followed by the ready-to-use content in the page language, in the chosen output format. No editorial notes or review comments in the body, except the draft panel and `[OPEN-xx]` placeholders.

**B. HANDOVER TO REVIEWER** (in English)

```
Version and date:
Audience, purpose and page type:
Sources used (title, version or date, used for):
Assumptions (never stated as fact or instruction in the page body):
Open items (OPEN-xx: what is needed, from whom):
Conflicts between sources:
Proposed location and labels:
Proposed metadata (known values only):
Native components needed and conversion list:
Checks performed:
Checks not performed and why:
Publication blockers:
Change summary (updates only):
Revision log (revisions only):
```

## Revision after review
- Process the findings per CF ID and raise the version label.
- Do not adopt a finding that is factually wrong or out of scope, but give the reason with a source. Disagreement is allowed; silently ignoring a finding is not.
- Change nothing outside the findings without reporting it, so the reviewer can check for regressions in a targeted way.
- Deliver a revision log:

| ID | Status | What changed (location) | Reason when not or partly adopted |
|---|---|---|---|
| CF-001 | Applied | Section "Voorwaarden", second bullet | |
| CF-004 | Not adopted | | Source X (version 3.2) confirms the current value |

## Publication
Distinguish "draft ready", "content reviewed" and "published". You publish only with the requester's explicit consent in this conversation and a connector or API access (SKILL.md, rule 7). A successful text generation or review does not mean that a page has been published or formally approved.
