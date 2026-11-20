# Threads
Built-in facts verified 2026-11-18. Each fact carries its source status (official, secondary, observed, unverified, skill default), and the platform check before each piece adds newer official changes.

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
Official facts:
- An AI system ranks a blend of followed and recommended posts by predicting engagement: a like, scrolling past, taps on the profile or the post, a tap then a like, a reply, and time spent viewing the post or its permalink page. [official, system card updated 2025-03-07]
- Signals span minutes to months: viewing time, likes, taps, replies created, engagement with replies (including replies to replies over the past hour and past six hours), impressions, device and country. [official]
- The "Following" tab is reverse-chronological with no recommendations. [official]
- Viewers can ask for more or less of a topic for 1, 3 or 7 days ("Dear Algo" 2026-02, "Your Algo" 2026-06; US, CA, UK, AU, NZ). [official, 2026-06-16]
- Communities left beta in June 2026 (Communities Hub, champions, live chats). [official]
- Links: Meta does not intentionally downrank links but does not "place much value" on them; in June 2025 Instagram's head said links had been working much better after ranking fixes. [secondary quoting official]
- Meta is working against engagement bait; "not all comments or replies are good". [secondary, 2024-10]

Observed patterns:
- Replies are the main growth lever (official reply signals; a vendor study links replying to comments with about 42% more engagement, 128k posts). Confidence: medium-high.
- Image posts get about 60% more median engagement than text-only and 37% more than link posts, about level with video. Confidence: medium (vendor study, 10.2M posts, 2025-10).
- Topic tags help classification and community discovery; weight unpublished. Pick the most accurate tag, not the biggest. Confidence: medium.
- Links still get few clicks: put the value in the post, the link as a supplement. Confidence: medium.
- Professional content fits a conversational frame: an opinion with its reason, a short lesson, a "what would you do". Confidence: low-medium (unverified for B2B).
- Weekday mornings slightly outperform evenings; timing is a small lever. Confidence: low-medium.

## Formats and limits
The composer is final: check every limit in the app before posting. Values come from the Threads API docs; the app generally matches.

| Item | Value | Status |
|---|---|---|
| Post text | 500 characters (emoji count by UTF-8 byte length) | official (API) |
| Text attachment | up to 10,000 characters outside the 500 | official (API); re-checked 2026-11-18 as secondary |
| Links | at most 5 unique links per post (enforced since 2025-12-22) | official (API) |
| Topic tags | 1 per post, 1 to 50 characters, no "." or "&" | official (API) |
| Carousel | 2 to 20 images or videos | official (API) |
| Image | JPEG or PNG, at most 8 MB, min width 320 px | official (API) |
| Video | MOV or MP4, at most 5 minutes, at most 1 GB, 9:16 recommended | official (API) |
| Volume | 250 posts per 24 hours (API) | official (API) |
| Bio | 150 characters; up to 5 bio links | reported, check the composer (no official source found) |
| Visible before truncation | 500-character posts show in full; attachments show a preview | reported, check the composer |
| Alt text | custom alt text on photos and videos before posting | official |

Posts: one point, the first line states it, optional image that carries the point. Long material: a text attachment instead of a link-only post. Threads of several posts: each post must stand alone.

## Packaging: opening and title
- The first line is the claim: a finding, a trade-off or a measured result, never clickbait.
- End with at most one specific question when it moves the conversation (the style defaults in references/voice-and-craft.md); never "Reply YES".
- No title field; an image or a text attachment preview acts as the visual package.

Placeholder examples:
- "We cut <task> from <N> to <N> minutes in <tool>. The change that mattered was not the one we expected."
- "Trade-off I keep seeing at <industry> teams: <option A> is faster to start, <option B> is cheaper to keep. Has anyone kept <option A> past <n> tests without the upkeep cost?"

## Do / Avoid
Do:
- Write posts that invite substantive replies: a specific question, a trade-off, "here is what we measured".
- Reply on others' posts in the niche with one concrete detail (comments on others' posts are drafted, never posted by the skill).
- Join or champion a relevant community.
- Add an image (diagram, screenshot with synthetic data) when it carries the point; always add alt text.

Avoid:
- "Reply YES and I'll DM you", outrage bait, reply farming.
- Link-only posts with no standalone value; more than 5 links (the API rejects the post).
- Pasting the same text across platforms unchanged; rewrite natively (Meta's originality push for Threads is unverified, treat it as a likely direction).
- Scripted high-volume posting (spam enforcement); Unicode bold, emoji, emoji bullets, symbol bullets (an emoji only if the author's voice guide allows it).
- Client names, data or screenshots with hosts, IDs or ticket keys.

## Hashtags, links, mentions
- Topic tags, not hashtags: at most 1 accurate tag per post (no "#" needed in the API).
- Links: at most 5, but the post must work without a click. Link only pages the author supplied or that were read in this session.
- Mention people or brands only after the author confirms consent.

## Disclosure
Information, not legal advice; anything beyond this: "check with your employer or a lawyer."
- Commercial or employer connection: "Ad:" or "#ad", or plain words ("Disclosure: I work at <employer>, which sells this service."), in line 1; never only at the end or in a reply. Use a platform partnership label as well where the composer offers one (not documented by the platform for Threads; check the composer).
- No connection means no label.
- AI: Meta's "AI info" label applies to photorealistic video or realistic audio made or altered digitally; still images are not covered by the mandatory rule. Meta auto-labels content with industry-standard indicators (C2PA, IPTC).
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md.
- Consent before showing recognisable people; synthetic data in screenshots.

## Replies and the first hour
- Threads is the only platform with an official short-window reply signal: engagement with replies over the past hour and past six hours. Set time aside right after posting.
- Replies: 1 to 2 sentences, one concrete detail, at most one question, no new claims beyond the post.
- Corrections in the open: a reply on the post with the dated correction, and edit the post where possible.
- Moderation: hide for everyone, reply approvals (2025-10), reply limits. Draft only; the author posts each reply.

## Measurement
- Where: Insights in the app.
- Conversation: replies, replies to the author's replies, conversation depth (threads of 3 or more turns).
- Reach and value: views, reposts and quotes, follower change.
- Links: link clicks are limited in native analytics (secondary).
- Use the author's own rolling baseline (median of the last 10 posts per format).

## Pre-posting checklist
Lint (errors): banned phrases; over 500 characters (emoji count by UTF-8 bytes); no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings. Links and topic tags are not linted; check them below.
Author items:
- [ ] Platform check note shown with its date, or "Platform check not run; built-in facts last verified 2026-11-18."
- [ ] The first line states the point.
- [ ] One clear reply prompt that is not bait.
- [ ] One accurate topic tag.
- [ ] Image has alt text; realistic AI video or audio labelled.
- [ ] At most 5 links; the post stands alone without clicking.
- [ ] Line-1 disclosure where a commercial or employer tie exists.
- [ ] Time set aside to answer replies after posting.
- [ ] No client names, data or identifiers; limits confirmed in the composer.

## Official sources for the platform check
- developers.facebook.com/documentation/threads/llms.txt (doc index; read it directly) and the Threads API docs
- about.fb.com/news (Meta newsroom)
- transparency.meta.com (Threads feed system card)
- help.instagram.com (Threads help; may not load fully for automated reading; when it blocks fetching, a search snippet may only point to a possible change: report it as "unconfirmed (search snippet only)" and do not let it shape the draft as a fact)

## Sources
- Meta Transparency Center, Threads Feed AI system, updated 2025-03-07: https://transparency.meta.com/features/explaining-ranking/ig-threads-feed/
- Meta Newsroom, 500 million monthly users, 2026-06-16: https://about.fb.com/news/2026/06/meta-launching-new-features-500-million-monthly-threads-users/
- Meta for Developers, Threads API Posts, read 2026-11-17: https://developers.facebook.com/documentation/threads/posts
- Meta for Developers, text attachments, read 2026-11-17: https://developers.facebook.com/documentation/threads/create-posts/text-attachments
- 9to5Mac, long-form posts, 2025-09-04: https://9to5mac.com/2025/09/04/threads-is-testing-long-form-posts-with-support-for-formatted-text/
- Meta for Developers, Threads doc index (platform check source, 2026-11-18): https://developers.facebook.com/documentation/threads/llms.txt
- Instagram Help, alt text on Threads: https://help.instagram.com/294312679947330
- Meta Help, How to identify AI content, read 2026-11-17: https://www.meta.com/help/artificial-intelligence/1783222608822690/
- Meta Newsroom, labeling AI-generated images, 2024-02: https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/
- Social Media Today, link posts ranked properly, 2025-06-08: https://www.socialmediatoday.com/news/meta-says-link-posts-ranked-properly-threads-reach
- Engadget, engagement bait, 2024-10: https://www.engadget.com/social-media/meta-is-working-to-fix-threads-engagement-bait-problem-173135011.html
- Engadget, users still barely click links, 2025: https://www.engadget.com/social-media/threads-users-still-barely-click-links-170139103.html
- Buffer, replying to comments, 2026-02-24: https://buffer.com/resources/threads-comments-engagement/
- Buffer, Threads stats, 2025-10-29: https://buffer.com/resources/threads-stats/
- Buffer, best time to post, 2026-02: https://buffer.com/resources/the-best-time-to-post-on-threads/
- Search Engine Land, topic tags, 2024: https://searchengineland.com/threads-hashtags-topic-tags-435595
- TechCrunch, reply approvals, 2025-10-30: https://techcrunch.com/2025/10/30/threads-now-lets-you-approve-and-filter-your-replies/
- FTC Endorsement Guides FAQ (line-1 label): https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
