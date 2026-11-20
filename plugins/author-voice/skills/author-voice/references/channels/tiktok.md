# TikTok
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
- The For You feed ranks on user interactions (likes, shares, follows, comments, content created), video information (captions, sounds, hashtags) and device and account settings (least weight). Strong signals, such as finishing a longer video, outweigh weak ones. Follower count and past hits are not direct factors. [official, 2020, still the canonical explainer]
- The feed avoids two videos in a row from the same creator or sound, filters duplicates, already-seen videos and spam, and mixes in content outside the viewer's interests. [official, 2020]
- Content ineligible for the For You feed is not removed; it can still appear in search and on the profile. Repeated breaks can make the whole account temporarily ineligible. [official, Community Guidelines effective 2026-09-24]
- Content that asks for gifts or inflates likes or follows is ineligible; bought engagement is removed; automation that bypasses TikTok's systems is prohibited. [official]
- Since 2026-01-22 US TikTok runs under a US joint venture that retrains the algorithm on US data; US feed behaviour may drift from the global feed. [secondary]

Observed patterns:
- The first 1 to 2 seconds decide distribution (likely through completion and watch time). Confidence: high on direction, low on any specific percentage.
- Posting 2 to 5 times a week is the efficient range; more posts add chances at a breakout, median views barely move. Confidence: medium-high (vendor study, 11.4M posts, skewed toward small businesses).
- TikTok works as a search engine: the keyword spoken, on screen and in the caption helps. Captions are an official input; speech or on-screen text indexing is not documented. Confidence: medium.
- Technical content: "mistake then fix" or tutorial formats, face to camera, one narrow topic per video, consistent series naming. Confidence: low (unverified).
- Photo posts can work for steps and checklists; no reputable comparison study. Confidence: low.

## Formats and limits
The composer is final: check every limit in the app before posting. API limits bind schedulers; the native app may allow more.

| Item | Value | Status |
|---|---|---|
| Video caption | 2,200 characters (API); native app reportedly 4,000 | official (API) / secondary |
| Photo post title | 90 characters | official (API) |
| Photo post description | 4,000 characters | official (API) |
| Photos per post | up to 35 | official (API) |
| Hashtags | at most 5 (in-app prompt; counts toward the caption) | secondary, no TikTok statement |
| Video length | upload up to 60 minutes; in-app recording and API up to 10 minutes | secondary |
| Aspect ratio | 9:16, 1080x1920 for video and photos | secondary |
| Bio | 80 characters | reported, check the composer (no official source found) |
| Visible caption before "more" | about 1 to 2 lines; no fixed number | reported, check the composer |
| Alt text | on photo posts, at upload or after | official |
| Auto captions | editable before publishing; viewers can toggle them | official |

Scripts: one topic per video; hook (problem or result) in second 1, then the steps, then one takeaway; write for speech, short sentences, the keyword said out loud once early. On-screen text: the claim in frame 1, short lines, outside the bottom and right-side buttons; spell tool names exactly. Captions (text under the video): keyword in the first line, any disclosure first, a few plain sentences. Photo posts: one step per slide, alt text on each slide, title within 90 characters.

## Packaging: opening and title
- Frame 1: the problem or the result as on-screen text and spoken at the same time; a concrete claim, never clickbait.
- Cover: the same claim in 3 to 6 words.
- At most one specific closing question (the style defaults in references/voice-and-craft.md); no "comment X to get" unless the author truly sends it and it does not inflate engagement.

Placeholder examples:
- On-screen text: "Our <tool> test passed locally and failed in CI. The cause was <cause>."
- Spoken first line: "<task> broke <N> builds last month. Here is the one-line fix in <tool>."

## Do / Avoid
Do:
- Say the keyword, show it on screen and repeat it in the caption's first line.
- Run recurring series ("<topic> mistake #<N>") so the account stays topically consistent.
- Film it yourself with your own voice or face; turn on and proofread auto captions.
- Post 2 to 5 times a week, sustainably.
- Turn a strong comment question into the next video with "Reply with video".

Avoid:
- Watermarked reposts from other apps, lightly edited clips of others, slideshows of others' screenshots.
- Gift or like baiting; "comment X" lures that inflate engagement.
- More than 5 hashtags, generic tags (#fyp), keyword stuffing.
- Emoji in captions or on-screen text, emoji bullets, Unicode bold (an emoji only if the author's voice guide allows it).
- Automation tools and bought engagement.
- Logos, employer or client names without permission; client screens, hosts or ticket IDs in shot.

## Hashtags, links, mentions
- At most 5 relevant hashtags (reported in-app prompt, not a confirmed cap), fewer is fine; they count toward the caption length.
- No clickable links in captions; a bio link only for eligible accounts (unverified). Link only pages the author supplied or that were read in this session.
- Mention people or brands only after the author confirms consent.

## Disclosure
Information, not legal advice; anything beyond this: "check with your employer or a lawyer."
- Commercial or employer connection: turn on the "Commercial content disclosure" toggle (required for branded content: gifts, paid posts, affiliate, ambassador) and say it in plain words or "#ad" in the first caption line and at the start of the video.
- Branded Content Policy (effective 2026-10-30) bans branded content for professional services, "including accounting, legal and immigration services", and for financial services, among others. The list is not exhaustive: an IT consulting or testing service post that is paid or sponsored needs a check of the live policy before posting.
- AI: label AI-generated or significantly edited content that shows realistic scenes or people, including AI avatars and cloned voices. Unlabelled content may be labelled, restricted or removed; misleading content on matters of public importance is not allowed even with a label. Content Credentials can trigger an automatic label.
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md.
- Consent before showing recognisable people; synthetic data on screen.

## Replies and the first hour
- No official reply weight and no official "first hour" signal; answer substantive comments the same day.
- Replies: 1 to 2 sentences, one concrete detail, at most one question, no new claims. "Reply with video" posts the answer in the comments and as a new video.
- Corrections in the open: a pinned or visible correction comment and, if needed, a short correction video. Draft only; the author posts each reply.

## Measurement
- Where: TikTok Studio > Analytics.
- Hook: drop in the first 3 seconds of the retention curve.
- Value: average watch time against length, "watched full video" percentage, shares, saves, follows per video.
- Discovery: traffic source (For You, Search, Profile); a search share shows evergreen value.
- Use the author's own rolling baseline (median of the last 10 posts per format); vendor benchmarks conflict.

## Pre-posting checklist
Lint (errors): banned phrases; caption over 2,200 characters (API limit), photo title over 90 or description over 4,000 characters; no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: more than 5 hashtags (reported, not a confirmed cap); built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] Platform check note shown with its date, or "Platform check not run; built-in facts last verified 2026-11-18."
- [ ] The hook is in the first second, as on-screen text and voice.
- [ ] One topic; the keyword spoken, on screen and in the caption.
- [ ] Original: no third-party watermark; the author's own voice or face.
- [ ] Captions on and proofread; tool names spelled exactly.
- [ ] Photo post: alt text on each slide, 1080x1920, at most 35 slides.
- [ ] Hashtags relevant and specific; caption fits the posting route (API 2,200; app reportedly 4,000).
- [ ] AI-generated label set where realistic AI media is used.
- [ ] Commercial tie: toggle on, line-1 disclosure, professional-services ban checked.
- [ ] No client names, screens or data; limits confirmed in the composer.

## Official sources for the platform check
- newsroom.tiktok.com
- support.tiktok.com (the help page for app-side limits may not load for automated reading; when it blocks fetching, a search snippet may only point to a possible change: report it as "unconfirmed (search snippet only)" and do not let it shape the draft as a fact)
- tiktok.com/legal/page/global/bc-policy/en (Branded Content Policy)
- tiktok.com/community-guidelines
- developers.tiktok.com (Content Posting API limits)

## Sources
- TikTok Newsroom, How TikTok recommends videos, 2020-06-18: https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you/
- TikTok Community Guidelines, FYF standards, effective 2026-09-24: https://www.tiktok.com/community-guidelines/en/fyf-standards
- TikTok Newsroom, Community Guidelines update, 2024-04-22: https://newsroom.tiktok.com/cgupdate
- TikTok Community Guidelines, Integrity and Authenticity (AIGC, fake engagement), effective 2026-09-24: https://www.tiktok.com/community-guidelines/en/integrity-authenticity
- TikTok for Developers, Direct Post (caption 2,200, is_aigc), read 2026-11-17: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
- TikTok for Developers, Photo Post (90 / 4,000 / 35), read 2026-11-17: https://developers.tiktok.com/doc/content-posting-api-reference-photo-post
- TikTok Branded Content Policy, effective 2026-10-30, re-checked 2026-11-18: https://www.tiktok.com/legal/page/global/bc-policy/en
- TikTok Newsroom, accessible TikTok (alt text, auto captions), 2025-05-23: https://newsroom.tiktok.com/creating-an-accessible-and-inclusive-tiktok?lang=en-150
- TechCrunch, alt text for photos, 2025-04-24: https://techcrunch.com/2025/04/24/tiktok-adds-support-for-alt-text-for-photos/
- TikTok Newsroom, reply to comments with video, 2020-06-18: https://newsroom.tiktok.com/en-us/product-tutorial-reply-to-comments-with-video
- Search Engine Land, US joint venture, 2026-01: https://searchengineland.com/tiktok-launches-u-s-controlled-joint-venture-467875
- Buffer, posting frequency, 11M+ posts, 2025-10-08: https://buffer.com/resources/how-often-should-you-post-on-tiktok/
- Social Media Today, five-hashtag limit, 2025-08 (re-checked 2026-11-18): https://www.socialmediatoday.com/news/tiktok-implements-five-hashtag-limit-per-post/757857/
- Metricool, video length, 2025: https://metricool.com/tiktok-video-length/
- Fortune, Content Credentials, 2024-05-09: https://fortune.com/2024/05/09/tiktok-deepfakes-ai-labels-content-credentials-adobe/
- Buffer, engagement benchmarks, 2025-26: https://buffer.com/resources/average-engagement-rate/
