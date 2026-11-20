# X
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
Official (open-source For You system, xai-org/x-algorithm, released January 2026) [X1]:
- Candidates come from followed accounts (in-network), embedding retrieval for out-of-network posts, SimClusters and a shared popular list; a reranker then trades some score for variety.
- A transformer predicts the probability of each action. The score is a weighted sum: positive actions (like, reply, repost, quote, share, DM share, copy-link share, follow author, clicks, dwell, video views) and negative ones (not interested, mute, block, report, not dwelled).
- Direction as of 2026-11-18: replies, quotes, DM shares and copy-link shares outweigh likes; mute, block, report and "not interested" weigh far more than any positive action. The weights change between commits (the copy-link weight went 20, 0, 20 within five days in November 2026), so never state a weight as fixed [X2]. Weights scale predicted probabilities, not counts; "1 report = N likes" is a misreading [X1].
- Posts older than 48 hours are filtered out of For You; muted and already-seen posts are dropped; branches of one conversation collapse [X1].
- Later posts by the same author in one feed decay; out-of-network posts are discounted; small new authors get a boost (mechanism in code, size not public) [X1].
- Updates of 2026-10-08 and 2026-10-13: ranking predicts time spent better, and retrieval is trained to surface posts people read to the end [X1].
- Not in the published code: a Premium boost, a hashtag signal or a link penalty. Training data and model weights are not released, and the Help Center confirms Premium "reply prioritization", so absence in code proves nothing [X1, X5].
- X may limit a post's reach for rule breaks or if "determined to be low quality", and runs experiments that may limit reach; a label shows and the author can appeal [X14].
- Grok topic labels: custom timelines label posts by topic, not by keyword or hashtag (reported, 2026-04) [X17].

Observed patterns:
- Posts people send to a colleague (checklist, decision rule, before/after number, short snippet) do best. Confidence: high for direction.
- Bait that annoys some readers is net negative. Confidence: high for direction.
- Paid accounts get far more reach (Buffer, 18.8M posts, 2024-2025). Confidence: medium; correlation, predates the 2026 ranker [X20].
- Link posts underperform in several datasets; X leadership denies a penalty (2026). Confidence: medium, unsettled [X7, X20].
- Text-only posts get the highest raw reach; images a better engagement rate; posts of 100-200 characters engage best. Confidence: medium (vendor data) [X21].
- Threads beat single posts: low confidence; under dwell weighting a thread helps only if people read on.
- Best time Tue-Thu, 12:00-18:00 audience-local. Confidence: low-medium [X22].

## Formats and limits
The composer is final. Check any limit there before posting.

| Item | Limit | Status |
|---|---|---|
| Post (free) | 280 weighted characters | official [X3] |
| Link | counts as 23 characters | secondary (reported by vendors, long-standing) |
| Longer posts | up to 25,000 characters for subscribers; per-tier split disputed (some cite 4,000) | reported, check the composer; unconfirmed (search snippet only) [X3] |
| "Show more" cutoff for long posts | not documented | unverified |
| Edit | subscribers; 1 hour, up to 5 edits; original posts and Quotes only (API: 30 minutes) | help page unconfirmed (search snippet only); API limit official [X4] |
| Articles | all paid tiers, businesses and organizations since January 2026 | official [X6] |
| Video | standard: 140 s, 512 MB; subscribers: up to 4 h (web, iOS), 10 min (Android) | official [X8] |
| Images | JPG/PNG/WEBP 5 MB, GIF 15 MB; up to 4 per post | official API docs; 4 per post not re-verified [X9] |
| Alt text | 1,000 characters per image; not for video | official [X10] |
| Bio | 160 characters | official [X11] |
| Display name | 50 characters | reported, check the composer |
| Communities | shut down May 2026; do not plan content for them | reported [X18] |
| Spaces | live; host can transfer admin to a co-host | official (partial) [X19] |

## Packaging: opening and title
Line 1 states the specific problem, result or opinion in under about 100 characters, so the post earns the read-through the ranker now trains for. No clickbait.
- "Our flaky-test rate on <team> fell from <n>% to <n>% after one change to waits."
- "<tool> retries in CI cost us <n> minutes per run and caught zero bugs."
Article titles: the result or question answered; the feed shows mainly the cover image [X6].

## Do / Avoid
Do:
- One concrete takeaway a reader would forward.
- Prefer one strong post, a long post or an Article over a padded thread. If a thread: every post adds a step, numbered (1/6), post 1 stands alone.
- Space posts out (author decay); duplicates are against the automation rules [X13].
- Code: a short readable image of at most about 15 lines with the key line as text and alt text, or real text in a long post or Article.
- Bio as role + niche + proof, within 160 characters.
- Ration dashes; no Unicode bold, no emoji and no emoji bullets (an emoji only if the author's voice guide allows it); at most one specific closing question.
Avoid:
- Engagement bait ("Like if you agree", "RT to save", "Comment YES for the PDF").
- Bursts of posts in an hour; near-duplicates.
- Automated replies, auto-DMs, scheduled posting on trends, engagement pods [X13, X15].
- Dunking or rage quote posts that draw reports and blocks.
- Relying on edits for replies or threads (not editable).

## Hashtags, links, mentions
- Hashtags: 0-2. The Help Center recommends no more than 2 (an official recommendation, not a cap); spaces or punctuation break a hashtag [X12]. Hashtags are banned in X ads since June 2025 (reported).
- Links: put the link in the body when it is the value; X leadership said in 2026 (reports of April and July) that links in replies are no longer needed and that link posts are not penalized [X7]. Make the post stand alone without a click. Link only pages supplied or read in this session.
- Mentions: tag only people involved; never a client's staff.

## Disclosure
- Commercial or employer connection: use X's Paid Partnerships label where offered (built-in label reported March 2026) and "#ad" or plain words in line 1, such as "Disclosure: I work at <employer>." The X policy lists #ad, #paidpartnership and #sponsored; prefer "#ad", because the UK guide advises against "sponsored" [X16, X23].
- AI: no general text-label rule. The synthetic and manipulated media policy covers deceptive media (labels, reduced visibility) [X24]. Since March 2026, unlabeled AI videos of armed conflict lose creator revenue sharing for 90 days (reported) [X25]. Label realistic AI images or video.
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md. [X26] Information, not legal advice.

## Replies and the first hour
Facts:
- Replies and the reply loop count: a reply is a weighted positive action and a bidirectional follow-reply boost exists in the published code; "author replies" is not a separate predicted action [X1].
- Negative reactions to a reply (mute, not interested) cost far more than it gains [X1].
- A post lives about 48 hours in For You, so the first hours matter [X1].
- Automation rules: automated replies based on keyword searches alone are not permitted; API automated replies were restricted in February 2026 and large numbers of AI reply accounts were removed in July 2026 (reported) [X13, X15].
- Authors can hide replies and change who can reply [X27].
Practice:
- Draft only: the author posts each reply by hand.
- 1-2 sentences, one concrete detail, at most one question, no new claims beyond the post.
- Corrections: reply to the own post with the correction; edited posts keep a visible history.

## Measurement
Native analytics (x.com/i/account_analytics; per-post analytics free, full dashboard for subscribers, unverified) [X28]:
- Impressions, engagements, engagement rate (engagements / impressions), profile visits, follows gained, link clicks.
- For a consultant: replies from relevant roles, profile visits that turn into DMs or calls.
Log each post after 48 hours; compare formats over 4+ weeks against the author's own baseline.

## Pre-posting checklist
Lint (errors): banned phrases; weighted length at most 280 (links = 23) unless the author confirms a long-post account; no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: more than 2 hashtags (official recommendation, not a cap); built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] Line 1 carries the claim in under about 100 characters.
- [ ] One takeaway a reader would forward; figures sourced.
- [ ] Format chosen on purpose: single post, long post, thread or Article.
- [ ] Media readable at phone width, alt text added, AI media labelled.
- [ ] Link in the body if it is the value; the post stands alone.
- [ ] Disclosure in line 1 plus the partnership label when a tie exists.
- [ ] No client names, hosts or personal data; codenames or "a client in <industry>".
- [ ] Last post at least 2-3 hours ago; author can reply in the first hours.

## Official sources for the platform check
- help.x.com (blocks automated reading; when it blocks fetching, a search snippet may only point to a possible change: report it as "unconfirmed (search snippet only)" and do not let it shape the draft as a fact)
- docs.x.com (character counting, edit and media limits)
- github.com/xai-org/x-algorithm (README "Notable Updates" only; the weights file is out of scope for the platform check)
- help.twitter.com/rules-and-policies/paid-partnerships (blocks automated reading; same snippet rule)

## Sources
- X1 xai-org/x-algorithm README, released 2026-01, Notable Updates to 2026-10-26, read 2026-11-17: https://github.com/xai-org/x-algorithm
- X2 Commit history of `home-mixer/params/param.rs`, commits 2026-11-13 to 2026-11-18 (copy-link weight 20, 0, 20), checked 2026-11-18: https://github.com/xai-org/x-algorithm
- X3 X Help Center, longer posts (undated; page blocked, unconfirmed (search snippet only), checked 2026-11-18): https://help.x.com/articles/119138 and https://help.x.com/articles/232427
- X4 X Help Center, edit post (page blocked, unconfirmed (search snippet only), checked 2026-11-18): https://help.x.com/en/using-x/edit-post ; X API edit posts: https://docs.x.com/x-api/fundamentals/edit-posts
- X5 X Help Center, X Premium (undated): https://help.x.com/en/using-x/x-premium
- X6 X Help Center, Articles (undated): https://help.x.com/en/using-x/articles ; PPC Land, 2026-01: https://ppc.land/x-opens-articles-to-all-premium-users-ending-exclusive-pricing-tier/ ; Android Central (date not confirmed): https://www.androidcentral.com/apps-software/x-hides-article-headlines
- X7 Roboin, X denies a link deboost and recommends in-post links, 2026-04-13: https://roboin.io/article/en/2026/04/13/x-denies-link-deboost-recommends-in-post-links/ ; a PPC Land report of about 2026-07-30 repeats the statement (ppc.land)
- X8 X Help Center, longer videos (undated): https://help.x.com/en/using-x/premium-longer-videos
- X9 X Developer docs, media best practices (undated): https://docs.x.com/x-api/media/quickstart/best-practices
- X10 X Help Center, image descriptions (undated): https://help.x.com/en/using-x/add-image-descriptions
- X11 X Help Center, customize your profile (undated): https://help.x.com/en/managing-your-account/how-to-customize-your-profile
- X12 X Help Center, how to use hashtags (undated): https://help.x.com/en/using-x/how-to-use-hashtags
- X13 X Help Center, automation rules (undated; seen 2026-04 version): https://help.x.com/en/rules-and-policies/x-automation
- X14 X Help Center, reach limited (undated): https://help.x.com/en/rules-and-policies/x-reach-limited
- X15 Startup Fortune, AI reply accounts removed, 2026-07-25: https://startupfortune.com/x-removes-42000-ai-reply-bot-accounts-and-the-warning-to-growth-marketers-is-impossible-to-ignore/ ; The Block, 2026: https://www.theblock.co/post/385847/
- X16 TechCrunch, X paid partnership labels, 2026-03-02: https://techcrunch.com/2026/03/02/x-ads-paid-partnership-labels-for-creators-so-they-can-ditch-the-hashtags/
- X17 TechCrunch, custom feeds, 2026-04-22: https://techcrunch.com/2026/04/22/hands-on-with-xs-new-ai-powered-custom-feeds/
- X18 TechCrunch, Communities shut down, 2026-04-23: https://techcrunch.com/2026/04/23/x-is-shutting-down-communities-because-of-low-usage-and-lots-of-spam/
- X19 X Help Center, Spaces (undated): https://help.x.com/using-twitter/spaces
- X20 Buffer, X Premium study, 2025-10-02: https://buffer.com/resources/x-premium-review/ ; Buffer engagement 2026, 2026-03-05: https://buffer.com/resources/state-of-social-media-engagement-2026/
- X21 Ordinal, engagement study, data to 2026-05: https://www.tryordinal.com/blog/twitter-x-engagement-data-study
- X22 Sprout Social, best times on X, 2026-03: https://sproutsocial.com/insights/best-times-to-post-on-twitter/
- X23 CAP/CMA Influencers' guide, October 2026: https://www.asa.org.uk/resource/influencers-guide.html ; FTC endorsement FAQ (undated): https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
- X24 X Help Center, synthetic and manipulated media (undated): https://help.x.com/en/rules-and-policies/manipulated-media
- X25 Engadget, AI labels on armed-conflict videos, 2026-03: https://www.engadget.com/social-media/x-to-require-ai-labels-on-armed-conflict-videos-from-paid-creators-citing-times-of-war-183631400.html
- X26 EU AI Act, Regulation (EU) 2024/1689, Article 50 (applies since 2026-08-02; unchanged by the amending Regulation (EU) 2026/1744): https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- X27 X Help Center, mentions and replies (undated): https://help.x.com/en/using-x/mentions-and-replies
- X28 X Help Center, activity dashboard (legacy, undated): https://help.twitter.com/en/managing-your-account/using-the-tweet-activity-dashboard/
