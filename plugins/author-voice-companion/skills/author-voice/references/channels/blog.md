# Blog
Built-in facts verified 2026-11-18. Each fact carries its source status (official, secondary, observed, unverified, skill default), and the platform check before each piece adds newer official changes.

Scope: the author's own site (search via Google) and cross-posting to Medium, Dev.to and Hashnode.

## Contents
- How distribution works
- Formats and limits
- Packaging: opening and title
- Do / Avoid
- Hashtags, links, mentions
- Disclosure
- Replies and the first hour
- Measurement
- Pre-posting checklist
- Official sources for the platform check
- Sources

## How distribution works
Official (Google Search Central):
- Google rewards helpful, people-first content however it is produced. Its self-assessment asks for original information or analysis, first-hand experience, and content a reader would bookmark or share [B2].
- E-E-A-T (Experience, Expertise, Authoritativeness, Trust; trust matters most) is not a direct ranking factor; it describes what the ranking systems aim to reward [B2].
- Who / How / Why: accurate bylines linked to the author's background, no fake personas or AI headshots, and an explained method (tests actually run) [B2].
- AI use is allowed. Producing many pages with AI "without adding value" can be scaled content abuse under the spam policies. Fact-check AI output, including title, meta description, structured data and alt text [B1, B7].
- Avoid writing to a word count, fake freshness date changes, trend chasing outside your expertise, and thin summaries of others' work [B2].
- There is no ideal word count; the meta keywords tag is ignored; duplicate content is not a manual-action matter [B5].
- Syndication: Google no longer recommends cross-domain canonical for syndicated copies and suggests noindex for partners; a canonical is a hint, not a directive (2023, secondary) [B6]. Medium, Dev.to and Hashnode set canonical but not noindex, so the original is usually, not certainly, chosen.

Observed patterns:
- Publishing on the own domain first and cross-posting later with a canonical protects ranking. Confidence: medium.
- Cross-posting brings discovery (Dev.to and Hashnode feeds, Medium tags) more than search traffic. Confidence: medium.
- First-hand evidence (real configs, failing-test output, numbers) separates a post from AI filler. Confidence: medium-high for reader trust; a direct ranking effect is unproven.
- Language-tagged code fences, copyable code and stated tool versions serve readers best. Confidence: high for usability, not a ranking claim.

## Formats and limits
The editor and the published HTML are final. Check them before announcing the post.

| Item | Guidance | Status |
|---|---|---|
| `<title>` | No length limit; truncated by device width. Unique, descriptive, agrees with the H1; brand at start or end with a separator [B3] | official; ~60 characters is an SEO-tool heuristic (observed) |
| Meta description | No length limit; one per page, distinct; Google often builds the snippet from page content [B4] | official; ~155 characters is a heuristic (observed) |
| URL slug | Short, descriptive words; no IDs or dates unless needed [B5] | official |
| Headings | One H1, then H2/H3 in semantic order (screen readers; Google is indifferent) [B5] | official |
| Internal links | 2-5 contextual links with descriptive anchor text [B5] | official for anchors; count is practice |
| Images | Alt text describing how the image relates to the content; decorative images `alt=""` [B5] | official |
| Code | Fenced blocks with a language tag, plus the tool and version tested on, as `<tool> <version>` | practice |
| Author | Byline linked to an author page; `Article` structured data with author [B2] | official |
| Canonical (own site) | Self-referencing `rel=canonical` on every post [B6] | secondary |
| Dev.to | `canonical_url:` in front matter, or Canonical URL in the rich editor; at most 4 tags | official; tag count reported, check the editor [B8] |
| Medium | "Import a story" keeps the date and sets canonical; manual paste needs "Customize canonical link" [B9] | official |
| Hashnode | Original-article URL in article settings; RSS import sets canonical | secondary (blog and changelog only) [B11] |

## Packaging: opening and title
The title states the one problem the post answers; the first paragraph gives the answer (TL;DR) before the detail. Each H2 should work as a standalone answer. No "In this article, we will explore" opener and no "In conclusion" ending.
- Title: "Why our <tool> retries hid <n> real failures"
- First line: "Retries in <tool> masked <n> failures for <team> for <n> weeks. Removing them cost one sprint and paid back in two."

## Do / Avoid
Do:
- Write from the author's own work, with codenames or "a client in <industry>": what ran, what broke, what changed, with numbers and their scope.
- One problem per post; front-load the answer; sentence-case headings.
- Copyable, tested code with versions; an "updated YYYY-MM" note only when the content changed.
- Link internally to related posts and a pillar page; link out to official docs for vendor claims.
- Bold is allowed for UI labels in blogs ("Select **Run**"); code font for commands, file names, config keys and package names.
- Ration dashes; no emoji in body text or headings (an emoji only if the author's voice guide allows it); at most one specific closing question, or end on the next step.
Avoid:
- Mass-produced or templated posts across topics (scaled content abuse) [B7].
- Word-count padding, date bumps without changes, thin rewrites of vendor docs [B2].
- Fake author personas or AI headshots [B2].
- Screenshots of code, untested snippets, missing versions.
- Keyword-stuffed titles; one meta description reused on every page [B3, B4].
- Pasting into Medium without fixing the canonical; cross-posting the same day as the original.

## Hashtags, links, mentions
- Own site: no hashtags. Dev.to tags: at most 4 (reported, check the editor); choose the most specific.
- Links: descriptive anchor text, never "click here" [B5]. Link only pages supplied or read in this session.
- Mentions: name people only with their consent; never name a client.
- Cross-posts: add "Originally published at <own-domain-url>" at the top or bottom of each copy.

## Disclosure
- Commercial or employer connection: there is no partnership toggle on the own site. State the tie in the first paragraph in plain words, or start with "Ad:" for paid content, such as "Disclosure: I work at <employer>, which sells this service." Affiliate links: "(paid link)" next to the link. Where a cross-post platform offers a disclosure field, use it as well.
- AI: Google recommends disclosure where readers would reasonably ask how the content was made [B1]. Disclose substantial AI drafting; the human edits and fact-checks every line.
- Medium AI policy (2024): fully AI-generated writing cannot be paywalled in the Partner Program; disclosed AI writing gets General Distribution only, not Boost; grammar and spell-check help needs no disclosure [B10].
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md. [B13] Information, not legal advice.

## Replies and the first hour
Facts:
- A blog has no feed ranking; there is no first-hour effect to chase. Comments and newsletter replies build the relationship.
Practice:
- Draft only: the author posts each reply.
- Reply fully, in a paragraph if needed. Email replies to a post are private; quote them publicly only with permission.
- Corrections: fix the post and add a visible "Correction (date): ..." note; no silent edits.

## Measurement
Google Search Console [B12]:
- Impressions, clicks, CTR and average position per query; indexed status (URL Inspection).
Site analytics:
- Engaged time, scroll depth, returning readers.
Outcomes for a consultant:
- Newsletter sign-ups, contact-form requests, referrals from cross-posts back to the own domain.
Deprioritise raw pageviews without engagement. Compare with the site's own baseline over several posts.

## Pre-posting checklist
Lint (errors): banned phrases; no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: title over 60 or description over 155 characters (SEO heuristics, not Google limits; run lint with --field title or --field description); reading level; built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] Title unique, descriptive, agrees with the H1.
- [ ] Meta description unique, states problem and answer.
- [ ] One H1; H2/H3 in order; slug short and descriptive.
- [ ] First-hand evidence present; every claim sourced.
- [ ] Code tested, fenced with a language tag, versions stated, no secrets, hosts or client data.
- [ ] 2-5 internal links with descriptive anchors; official docs linked for vendor claims.
- [ ] Alt text on meaningful images; transcript or captions for video.
- [ ] Byline linked to the author page; structured data valid.
- [ ] Self-canonical set; post indexed before cross-posting.
- [ ] Each copy (Medium via "Import a story", Dev.to, Hashnode) has its canonical, checked in the published HTML.
- [ ] Disclosure in the first paragraph when a tie exists; AI use disclosed where substantial.

## Official sources for the platform check
- developers.google.com/search/docs
- developers.google.com/search/blog (Search Central blog)
- status.search.google.com (named ranking updates)
- help.medium.com
- dev.to/help
- hashnode.com/blog (no standalone docs page found for canonical settings)

## Sources
- B1 Google Search Central, using generative AI content (undated; current 2026, read 2026-11-17): https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- B2 Google Search Central, helpful, people-first content (undated; read 2026-11-17): https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- B3 Google Search Central, title links (undated; read 2026-11-17): https://developers.google.com/search/docs/appearance/title-link
- B4 Google Search Central, snippets (undated; read 2026-11-17): https://developers.google.com/search/docs/appearance/snippet
- B5 Google Search Central, SEO Starter Guide (undated; read 2026-11-17): https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- B6 Search Engine Land, canonical for syndicated content, 2023-05 (secondary): https://searchengineland.com/google-no-longer-recommends-canonical-tags-for-syndicated-content-406491 ; SE Roundtable on noindex, 2023-07: https://seroundtable.com/google-syndication-canonical-noindex-feedback-35688.html ; Google doc: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- B7 Google spam policies, scaled content abuse (from 2024-03): https://developers.google.com/search/docs/essentials/spam-policies
- B8 DEV Community help, writing, editing, scheduling (undated; read 2026-11-17): https://dev.to/help/writing-editing-scheduling
- B9 Medium Help, importing a post (about 2026-08): https://help.medium.com/hc/en-us/articles/214550207 ; import troubleshooting: https://help.medium.com/hc/en-us/articles/360033931713
- B10 Medium Help, AI content policy (effective 2024-05-01): https://help.medium.com/hc/en-us/articles/22576852947223
- B11 Hashnode Townhall, republishing posts (pre-2025): https://townhall.hashnode.com/why-you-should-republish-your-devblog-posts-and-how-to-do-it ; Hashnode CLI, 2026: https://hashnode.com/blog/hashnode-cli
- B12 Google Search Console metric names (unverified; confirm the names in Search Console)
- B13 EU AI Act, Regulation (EU) 2024/1689, Article 50 (applies since 2026-08-02; unchanged by the amending Regulation (EU) 2026/1744): https://eur-lex.europa.eu/eli/reg/2024/1689/oj
