# Chain mode: from brief to publication

Chain mode coordinates the brief (brief.md), writing, independent review, revision, re-review and publication. The coordinator guards the brief, the order, the status, the independence of the review, the findings register and the publication gate; it does not write or assess the content itself.

## Contents
- Step 1: Brief
- Step 2: Writing
- Step 3: Independent review
- Step 4: Revision loop
- Step 5: Publication gate
- Several pages or creators
- Status report to the requester
- What the coordinator does not do

## Step 1: Brief
Turn the request into a brief according to brief.md. Have the requester confirm the brief for large work or an ambiguous request; otherwise, show the brief briefly and continue.

## Step 2: Writing
Give the creator the brief and the sources. If subagents are available, run the creator as a separate agent and pass it the brief, the sources and the full content of writing.md and output.md; a new agent does not know this skill. On delivery, check only that the form is complete: parts A and B present, version label present, open items listed. Assessing the content is the reviewer's job.

## Step 3: Independent review
Give the reviewer only the brief, the page content, the creator handover, the sources and the full content of review.md and scoring.md. Do not pass on the creator's reasoning or intermediate steps. Preferably run the reviewer as a separate agent; a new agent does not know this skill, so the review rules go along explicitly. Whoever shares the same reasoning misses the same blind spots; that is why writing, reviewing and releasing stay separate.

If there are no subagents and you perform both roles in one session, tell the requester that the review is a self-review. For runbooks, policies, decisions and security-related content, recommend a human review or a separate session.

Pass on the review depth from the brief. If none was given, use "full" for runbooks, policies, decisions and security-related content, and "standard" otherwise.

## Step 4: Revision loop
| Reviewer verdict | Next action |
|---|---|
| PUBLICATION-READY | Go to step 5 |
| PUBLICATION-READY AFTER MINOR CORRECTIONS | The creator processes the named points; the reviewer re-reviews only those IDs (depth "quick"). If only environment checks remain open, go to step 5 and carry them out there |
| REVISION REQUIRED | The creator revises with a revision log; the reviewer re-reviews in full |
| INSUFFICIENTLY VERIFIABLE | No creator round. Back to the requester with the concrete sources or decisions needed |

Keep a findings register across all rounds:

| ID | Severity | Round 1 | Round 2 | Round 3 | Note |
|---|---|---|---|---|---|
| CF-001 | P1 | Open | Resolved | | |

Stop rules:
- After two revision rounds with the same unresolved blocker, stop the loop. Put to the requester or content owner: the problem, the decision or source needed, and the options.
- If the reviewer maintains a finding that the creator rejects with a rationale, the coordinator does not decide on the content. Put the dispute, with both arguments, to the content owner or requester.
- Never adjust the reviewer's verdict or score yourself.

## Step 5: Publication gate
Status model:
- **Draft ready:** the creator has delivered; not yet reviewed.
- **Content reviewed:** the verdict is PUBLICATION-READY, or PUBLICATION-READY AFTER MINOR CORRECTIONS with only environment checks open.
- **Ready to publish:** every item on the publication checklist is ticked, except the post-publication checks.
- **Published:** the page is in the target space and the post-publication checks have been carried out.

Publication checklist:
- [ ] Verdict and status as required above.
- [ ] No `[OPEN-xx]` placeholders and no draft panel left.
- [ ] Target space and parent page known.
- [ ] Page restrictions suited to the classification, confirmed by the requester.
- [ ] Labels and, where required, the content owner recorded.
- [ ] One-sentence version comment ready.
- [ ] The requester's explicit consent to this publication, given in this conversation.

Execution:
- Ask for one explicit consent that names the target space, parent page, page restrictions and the action: "create draft" or "publish". Creating a draft is also a write action in the target space.
- Know what the publishing tool does before the first write. On Confluence Cloud (REST API v2) a new page is published unless its status is set to draft, and page restrictions are a separate call (official: [Create page](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/#api-pages-post), [Content restrictions](https://developer.atlassian.com/cloud/confluence/rest/v1/api-group-content-restrictions/#api-content-id-restriction-post)). With the Atlassian Rovo MCP server (Cloud only), check before the first write whether its create tool accepts a draft status and which tool sets restrictions ([supported tools](https://support.atlassian.com/atlassian-rovo-mcp-server/docs/supported-tools/)). Data Center users get paste-ready content or use the REST API. For any other connector, read the tool's description; if it does not say, assume that it publishes.
- A page that needs restrictions: create it with an explicit draft status, set the restrictions, read back the space, parent page and restrictions, then ask for the consent to publish. On Cloud, a page can also be created as private (only the creator can view and edit it) before its restrictions are set. If the tool cannot create a draft or set restrictions, stop and deliver paste-ready content. Never publish first and restrict afterwards.
- Say in advance that publishing or updating can notify people who watch the page. Turn notifications off (Cloud: the notification option in the update settings; Data Center: the notification option when saving; REST: `minorEdit`) only at the requester's request.
- For an update: work from the version number you read. If the page has changed in the meantime, stop and report it; never overwrite other people's changes. An API update is merged into any unpublished draft and, when the two differ significantly, "may entirely override what was previously in the draft" (official, Cloud, [Update page](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page/#api-pages-id-put)). Check for a draft first (Cloud REST v2: `GET /pages/{id}` with `get-draft`; checked against Atlassian's OpenAPI spec on 2026-11-17). If a draft exists, or the tool cannot tell, do not update through the API: deliver the change as a marked diff or paste-ready section for the page owner to apply in the editor, and say why.
- If there is no connector, deliver paste-ready content plus the conversion list and the checklist, and say that the page has not been published yet. Do not publish through browser automation without an explicit instruction.
- After publication: check the headings, panels, macros, tables, code blocks, links and display on a narrow screen. If you cannot view the page yourself, give this check to the requester as a checklist and mark the status as "published, render check open".

## Several pages or creators
- First fix the common basis: the page tree (title and a one-sentence purpose per page), audience, glossary, sources and form of address. Have the requester confirm this basis.
- Divide the work by bounded topic: one creator per page or section, no simultaneous changes to the same section.
- Have each page reviewed separately.
- Then have an integration review carried out across all pages: terminology, cross-references, duplication, tone and responsibilities. Findings per page get a page prefix (for example CF-P2-001); integration findings get CF-INT-001.
- Do not automatically treat contributions from agents as verified facts.

## Status report to the requester
After each step, report briefly in English (or in the language the requester explicitly asked for):

| Page | Version | Status | Verdict | Score | Open P0/P1 | Next step |
|---|---|---|---|---|---|---|

Below it, name only what the requester must do or decide.

## What the coordinator does not do
- Write or rewrite page content.
- Assess the content itself, or adjust the reviewer's verdict or score.
- Invent owners, deadlines, decisions or approvals.
- Publish without explicit consent.
- Continue a rewrite loop after the stop rule.
