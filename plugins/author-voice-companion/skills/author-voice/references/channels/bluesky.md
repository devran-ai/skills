# Bluesky
Built-in facts verified 2026-11-18. Each fact carries its source status (official, secondary, observed, unverified, skill default), and the platform check before each piece adds newer official changes. A short Mastodon section follows the formats part.

## Contents
- How distribution works
- Formats and limits (with Mastodon)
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
Official:
- Users read Following, Discover and custom feeds they pin. Anyone can build a feed generator that returns a list of post IDs [S1].
- The ranking of the main Discover feed is not published. Bluesky's 2026 roadmap prioritises a "more intelligent" Discover feed (secondary, 2026-01) [S2].
- Starter packs: shareable lists of up to 150 accounts and up to 3 custom feeds; they do not appear in search, so they spread by link; the creator is notified on joins (2024 limits, possibly outdated) [S3].
- Moderation is composable: Bluesky's own moderation plus up to 9 subscribed labelers [S4].
- Community Guidelines (updated 2025-09-19): no spam, no repeated disruptive posting, no artificial inflation of engagement or followers, no manipulation of social signals; commercial, sponsored or advertising content must be "clearly identified" [S5].
- Verification: blue checks come from Bluesky and Trusted Verifiers; they cannot be bought. For individuals, a domain handle is the self-verification route [S6].
- A setting that keeps public posts out of Discover is reported (unverified wording).

Observed patterns (no official weights exist):
- Substantive replies and conversation in the niche drive reach more than broadcasting. Confidence: medium-high.
- Getting into a niche starter pack or topic feed (testing, dev) brings more follows than hashtags. Confidence: medium.
- Posts with external links reportedly do worse in Discover; many put the insight in the post and the link in a card or reply. Confidence: low-medium, unverified.
- Early engagement helps a post reach Discover and topic feeds. Confidence: low-medium (marketing blogs).
- Numbered self-reply threads work for walkthroughs when post 1 stands alone. Confidence: medium.
- A domain handle signals professional identity. Confidence: medium.
- The audience is sensitive to AI images and AI text; undisclosed AI content draws pushback. Confidence: medium.

## Formats and limits
The composer is final. Check any limit there before posting.

| Item | Limit | Status |
|---|---|---|
| Post text | 300 graphemes and 3,000 UTF-8 bytes; both apply | official lexicon, live-checked 2026-11-18 [S7] |
| Links | count at the length typed; no auto-shortening | secondary |
| Embeds | one per post: images, video, external link card, or quote | official lexicon [S7] |
| Images | usually up to 4 per post | secondary; size per image reported, check the composer |
| Video | 1 per post, up to 10 min and 300 MB (since 2026-08) | official post + secondary [S8] |
| Alt text | yes; "Require alt text before posting" setting per device; cannot be added after posting; length 1,000 or 2,000 characters (sources conflict) | secondary; length reported, check the composer [S9] |
| Markdown | none; rich text via facets (links, mentions, hashtags) | secondary |
| Edit | no post edit | observed; check the current app |
| Self-labels | porn, sexual, nudity, graphic-media, !no-unauthenticated | official [S4] |

Mastodon (docs.joinmastodon.org) [S10]:
- 500 characters by default on many servers; each server can change it. Every URL counts as 23 characters; for mentions only the username counts.
- Lint has no Mastodon channel: check Mastodon length in the composer (500 characters by default on many servers, URL counts as 23; instance limits vary).
- Up to 4 images (16 MB each), or 1 video (99 MB), 1 GIF or 1 audio file. Polls: 4 options of 25 characters.
- Content warnings collapse the post. Visibility: Public, Quiet public, Followers only, Private mention.
- Home timeline is chronological; discovery runs through hashtags, boosts and server or Explore trends.
- Edit is supported. Rules differ per server; many require automated accounts to be flagged as bots (observed).
- Community norms (observed, high confidence): CamelCase hashtags matter much more than on Bluesky; posts without alt text may not be boosted.

## Packaging: opening and title
Post 1 must stand alone and carry the claim; any detail goes in numbered replies below it. A concrete first line, never clickbait, written natively (not a pasted X or LinkedIn post).
- "Removed retries from <tool> for <team>: <n> hidden failures surfaced in a week. Thread on what we changed. 1/4"
- "We cap E2E run time in CI at <n> minutes. It hurts, and here is what we cut first. 1/3"

## Do / Avoid
Do:
- Reply to people in the niche with specifics.
- Join or build a QA or test-automation starter pack or feed.
- Use a domain handle if the author has a domain.
- Count graphemes including the full URL.
- Ration dashes; no Unicode bold, no emoji and no emoji bullets (an emoji only if the author's voice guide allows it); at most one specific question.
Avoid:
- Repeating the same promotional post or reply.
- Follow-unfollow schemes and engagement bait (against the guidelines) [S5].
- Image-only text without alt text.
- Undisclosed AI images or text.
- Cross-posting X- or LinkedIn-formatted copy unchanged (tags, emoji walls).

## Hashtags, links, mentions
- Hashtags: use sparingly on Bluesky (no official number exists, so lint sets no cap). On Mastodon, use a few CamelCase hashtags, because they drive discovery there.
- Links: choose on purpose between a link card, a link in the post, or a link in a reply; the full URL counts toward 300. Link only pages supplied or read in this session.
- Mentions: tag only people involved; never a client's staff.

## Disclosure
- Commercial or employer connection: Bluesky has no partnership toggle. The guidelines require commercial content to be "clearly identified" [S5], so put "#ad" or plain words in line 1, such as "Disclosure: I work at <employer>, which sells this." On Mastodon, follow the server rules as well.
- AI: Bluesky has no dedicated AI-content policy beyond synthetic intimate imagery and abuse material [S5]. The audience expects disclosure; label realistic AI images or video and disclose substantial AI drafting.
- Sensitive media: set the matching self-label [S4]; on Mastodon use a content warning where the server norms ask for one.
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md. [S11] Information, not legal advice.

## Replies and the first hour
Facts:
- No documented reply weighting; feeds are user-chosen and Following is chronological [S1, S5].
- The guidelines ban spam, manipulation of social signals and automated harassment systems [S5].
- Any "first hour" effect is unverified (marketing blogs only).
Practice:
- Draft only: the author posts each reply by hand.
- 1-2 sentences within 300 graphemes, one concrete detail, at most one question, no new claims beyond the post.
- Corrections: there is no post edit, so reply to the own post with the correction, and delete and repost only if the error is harmful.

## Measurement
No official analytics dashboard is documented by the platform. Use the counts on each post:
- Replies (and who replies), reposts and quotes, follows after a post or from a starter pack.
- For a consultant: conversations with relevant roles that move to DMs or calls.
Compare with the author's own baseline over several weeks; one post is noise.

## Pre-posting checklist
Lint (errors): banned phrases; at most 300 graphemes including the full URL and at most 3,000 UTF-8 bytes (Bluesky only; lint has no Mastodon channel); no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] Post 1 stands alone; thread numbered if used.
- [ ] Alt text on every image or video.
- [ ] Self-label set if sensitive; commercial content identified in line 1.
- [ ] Link placement chosen on purpose.
- [ ] Mastodon: length checked in the composer (500 by default on many servers, URL = 23; instance limits vary); CamelCase hashtags and a content warning where the server asks.
- [ ] AI-assisted media or substantial AI text disclosed.
- [ ] No client names, hosts or personal data; codenames or "a client in <industry>".

## Official sources for the platform check
- github.com/bluesky-social/atproto, lexicon at `packages/api/lexicons/app/bsky/feed/post.json`; read it via raw.githubusercontent.com
- docs.bsky.app (custom feeds docs now redirect to bsky.network)
- bsky.social/about/blog and bsky.social/about/support/community-guidelines
- docs.joinmastodon.org
- github.com/mastodon/mastodon releases

## Sources
- S1 Bluesky docs, custom feeds (read 2026-11-17; redirects to bsky.network): https://docs.bsky.app/docs/tutorials/custom-feeds
- S2 Dataconomy, Bluesky 2026 roadmap, 2026-01-28 (secondary): https://dataconomy.com/2026/01/28/bluesky-reveals-2026-roadmap-prioritizing-discover-feed/
- S3 Bluesky blog, starter packs, 2024-06-26: https://bsky.social/about/blog/06-26-2024-starter-packs
- S4 Bluesky docs, moderation and labels (read 2026-11-17): https://docs.bsky.app/docs/advanced-guides/moderation and https://atproto.com/guides/labels ; moderation architecture: https://docs.bsky.app/blog/blueskys-moderation-architecture
- S5 Bluesky Community Guidelines, updated 2025-09-19: https://bsky.social/about/support/community-guidelines
- S6 Bluesky blog, verification, 2025-04-21: https://bsky.social/about/blog/04-21-2025-verification
- S7 atproto lexicon `app.bsky.feed.post` (maxGraphemes 300, maxLength 3000; last change 2026-10-15), checked 2026-11-18: https://github.com/bluesky-social/atproto/blob/main/packages/api/lexicons/app/bsky/feed/post.json
- S8 Engadget, 10-minute videos, 2026-08: https://engadget.com/2244638/bluesky-now-supports-10-minute-videos-larger-file-sizes/ ; video launch, 2024-09-11: https://bsky.social/about/blog/09-11-2024-video
- S9 Accessible Social, alt text on Bluesky (secondary, read 2026-11-17): https://accessible-social.com/images-and-visuals/alt-text/bluesky
- S10 Mastodon docs, posting (read 2026-11-17): https://docs.joinmastodon.org/user/posting/
- S11 EU AI Act, Regulation (EU) 2024/1689, Article 50 (applies since 2026-08-02; unchanged by the amending Regulation (EU) 2026/1744): https://eur-lex.europa.eu/eli/reg/2024/1689/oj
