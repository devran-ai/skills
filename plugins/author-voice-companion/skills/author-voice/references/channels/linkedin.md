# LinkedIn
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
Official (LinkedIn Pressroom and Engineering Blog, 2026-03-12):
- One retrieval system built on LLM embeddings matches members and posts by meaning. It replaced the older trending, collaborative-filtering and chronological-network sources, so a post can reach people outside the author's network on topics they care about [L1, L2].
- The model reads post text, format, author details (name, headline, company, industry), engagement counts (as percentile buckets) and article metadata. A plainly named topic and a clear headline help matching [L2].
- A sequential Generative Recommender reads each member's history and predicts passive actions (click, skip, long dwell) and active ones (like, comment, share). Long dwell is an explicit signal [L2].
- New posts are embedded in near real time and refreshed within minutes as engagement grows [L2].
- LinkedIn says it demotes engagement bait ("comment to agree"), video that does not match its text, recycled low-substance posts, comment automation, engagement pods and unauthorised third-party tools [L1]. The Professional Community Policies ban agreeing in advance to like or reshare each other's posts [L4].
- LinkedIn publishes no rule against AI-written posts; its target is automated engagement and generic, low-substance text [L1, L13].
- No LinkedIn document says link posts are demoted [L1, L2].

Reported, not confirmed:
- "Profile Relevance" out-of-network retrieval (Engineering Blog post of 2026-11-09, per trade press): a post becomes eligible after an unconnected member engages. Original post not opened [L20]. Confidence: medium.
- Per-viewer comment ranking from August 2026 (trade press) [L19]. Confidence: low-medium.

Observed patterns (no fixed weights exist in public; treat as direction only):
- Document carousels have the highest engagement rate of any format (Buffer 2M+ posts, 2025; other 2025-2026 datasets agree). Confidence: high for engagement rate, unclear for reach [L10].
- 2-5 posts a week raise impressions per post compared with one a week, within the same account. Confidence: medium-high [L10].
- Links in the body: studies conflict (lowest median engagement in one dataset, higher interactions in another). Confidence: contested. "Link in first comment" as a fix: low [L10, L11].
- Substantive early comments extend distribution; "Great post!" adds little. Confidence: medium for direction; any "5x in the first hour" figure is unverified [L2].
- Best time Tue-Thu late morning to afternoon. Confidence: low-medium; the author's own analytics win [L15, L16].

## Formats and limits
The composer is final. Check any limit there before posting.

| Item | Limit | Status |
|---|---|---|
| Post text | 3,000 characters | official [L18], live-checked 2026-11-18 |
| Visible before "...see more" | about 140 (mobile), about 210 (desktop); varies with line breaks | reported, check the composer |
| Comment | 1,250 characters | reported, check the composer |
| Headline | 220 characters; about 60-70 visible in search, comments and invites | reported, check the composer |
| About | 2,600 characters; about 300 visible before "see more" | reported, check the composer |
| Article body | about 110,000-125,000 characters (sources conflict) | reported, check the composer |
| Images | up to 20 per post; JPG/PNG/GIF/WEBP; 5 MB; aspect 3:1 to 4:5 | official [L7, L8] |
| Document (carousel) | PDF/PPT(X)/DOC(X); 100 MB; 300 pages | official [L8, L9] |
| Video | 3 s minimum; up to 15 min desktop, 10 min mobile; 5 GB | official for size; length reported, check the composer; help page unconfirmed (search snippet only) [L8] |
| Edit | post text any time, shown as "Edited"; media cannot be replaced; articles editable on desktop | official [L6] |

Formats:
- Post: one idea, a first-hand detail, a usable takeaway.
- Document carousel: 6-12 pages, 4:5 or 1:1, large type, one point per page (practice). The post text above it must stand on its own.
- Article: long form on LinkedIn; connections are not re-notified on edits [L6].
- Newsletter: subscribers are notified (push, in-app, email) for each edition; a standalone article is not [L12].
- Headline and About: they sit next to every post and feed retrieval [L2]. Headline: role + niche + proof, in plain words. About: the first ~300 characters (reported, check the composer) carry who you help and with what.
- Comments on others' posts: a reply under someone else's post is a public piece under the author's name; same rules as a post.

## Packaging: opening and title
The first ~140 characters (reported, check the composer) must carry the topic and one concrete claim from real work (style default: a concrete opening claim, never clickbait). No scene-setting, no rhetorical question.
- "We cut <metric> from <n>% to <n>% for <team> by removing one retry rule. Here is the rule."
- "<tool> <version> broke <n> of our tests on upgrade. Three were real bugs."
Carousel page 1 and article titles follow the same rule: state the result or the question answered.

## Do / Avoid
Do:
- Name the topic plainly with exact vendor spelling, so retrieval matches the post to the right readers.
- Short paragraphs, one idea, a number with its scope, a takeaway.
- At most one specific closing question, only when the author wants the answer.
- Ration dashes (style default); no Unicode bold, no emoji, no emoji or symbol bullets (an emoji only if the author's voice guide allows it).
- Alt text on every image; captions (SRT on desktop) on video [L7, L21].
- Steady cadence rather than bursts.
Avoid:
- Engagement bait: "comment YES", "agree?", reaction polls, "comment for the PDF", chain posts [L1, L3].
- Pods, auto-commenting, tools that fake engagement [L1, L4, L14].
- Media that does not match the text; recycled listicle filler [L1].
- Generic AI-sounding text with no first-hand detail.
- Client names or confidential data; use codenames or "a client in <industry>".

## Hashtags, links, mentions
- Hashtags: 0-3. LinkedIn said they help reach the right audience but do not increase reach, and heavy use can reduce visibility (2023, secondary) [L5]. Following a hashtag was removed in late 2024 (blog report).
- Links: choose by reader value. In the body when the link is the point; otherwise omit or test placement on the author's own account. Link only pages supplied or read in this session.
- Mentions: @Name notifies the person. Tag only people who were involved and agreed; never a client's staff without consent.

## Disclosure
- Commercial or employer connection: turn on the "Brand partnership" toggle (required when posting "in exchange for value"; public posts only; it resets to Off for each post) [L17] and state the tie in line 1, before "...see more": "#ad" or plain words such as "Disclosure: I work at <employer>, which sells this service." Profile listing alone is not enough. "Views are my own" never replaces it.
- No connection, no label.
- AI: no mandatory text label. LinkedIn recommends saying so when the post relies heavily on AI and that is not obvious [L13]. Signed images and video can show a C2PA Content Credentials icon [L13]. Label realistic AI images or video; never present them as real.
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md. [L22] Information, not legal advice.

## Replies and the first hour
Facts:
- LinkedIn ranks comments by relevance, not recency (2017) [L23].
- It targets comment automation and third-party tools; the User Agreement (effective 2025-11-03) bans bots that comment, like or share [L1, L14].
- No public weight for author replies exists. "Golden hour" and "reply within 60 minutes" claims are unverified.
Practice:
- Draft only: the author reads, edits and posts each reply by hand.
- Answer substantive comments the same day, corrections first, in the open with a visible correction note on the post.
- Each reply adds one concrete detail, at most one question, no new claims beyond the post.
- On others' posts: add one specific point from experience; no pitch, no link unless asked.

## Measurement
Native post and creator analytics [L24]:
- Impressions (an estimate; includes reposts by others), members reached.
- Comment count and depth, reposts with commentary, saves and sends where shown.
- Profile views and followers gained from the post.
- For a consultant: DMs, call requests, inbound leads.
Compare with the author's own 90-day median, change one thing at a time, and read single posts as noise.

## Pre-posting checklist
Lint (errors): banned phrases; length at most 3,000; no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: more than 3 hashtags (recommendation); headline over 220 or About over 2,600 (reported limits); reading level; built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] First ~140 characters carry the topic and the claim.
- [ ] One idea, a first-hand detail, a takeaway; every claim sourced.
- [ ] Disclosure in line 1 plus the Brand partnership toggle when a tie exists.
- [ ] Alt text and captions; carousel readable on a phone.
- [ ] Link decision made on purpose; mentions only with consent.
- [ ] No client names, hosts, ticket IDs or personal data.
- [ ] Author can answer comments the same day.
- [ ] Headline and About are current.

## Official sources for the platform check
- linkedin.com/help (posts a528176, brand partnership a1627083, AI content a1481496)
- linkedin.com/legal/professional-community-policies
- linkedin.com/blog/engineering (also engineering.linkedin.com/blog)
- news.linkedin.com (blocks automated reading; when it blocks fetching, a search snippet may only point to a possible change: report it as "unconfirmed (search snippet only)" and do not let it shape the draft as a fact)

## Sources
- L1 LinkedIn Pressroom, Improving the Feed, 2026-03-12, live-checked 2026-11-18: https://news.linkedin.com/2026/ImprovingTheFeed
- L2 LinkedIn Engineering, next generation of the Feed, 2026-03-12: https://www.linkedin.com/blog/engineering/feed/engineering-the-next-generation-of-linkedins-feed
- L3 LinkedIn Help, Spam (about 2024): https://www.linkedin.com/help/linkedin/answer/a1338787
- L4 Professional Community Policies (undated, read 2026-11-17): https://www.linkedin.com/legal/professional-community-policies
- L5 Buffer, answers from the LinkedIn team, 2023-01-03: https://buffer.com/resources/what-really-works-on-linkedin-answers-from-the-linkedin-team/
- L6 LinkedIn Help, edit a post and edit articles (undated): https://www.linkedin.com/help/linkedin/answer/a522811 and https://www.linkedin.com/help/linkedin/answer/a515989
- L7 LinkedIn Help, share photos (about 2024): https://www.linkedin.com/help/linkedin/answer/a527229
- L8 LinkedIn Help, media file types (about 2026-09): https://www.linkedin.com/help/linkedin/answer/a564109
- L9 LinkedIn Help, upload documents (read 2026-11-17): https://www.linkedin.com/help/linkedin/answer/a518909
- L10 Buffer, how often to post on LinkedIn, 2025-08-28: https://buffer.com/resources/how-often-to-post-on-linkedin/
- L11 Search Engine Journal, Metricool link study (2025): https://www.searchenginejournal.com/linkedin-study-finds-adding-links-boosts-engagement-by-13/544524/
- L12 LinkedIn Help, newsletters best practices (pre-2025): https://www.linkedin.com/help/linkedin/answer/a517940
- L13 LinkedIn Help, content created with AI (read 2026-11-17) and Content Credentials: https://www.linkedin.com/help/linkedin/answer/a1481496 and https://www.linkedin.com/help/linkedin/answer/a6282984
- L14 LinkedIn User Agreement s8.2 (effective 2025-11-03): https://www.linkedin.com/legal/user-agreement
- L15 Sprout Social, best times on LinkedIn, 2026-03: https://sproutsocial.com/insights/best-times-to-post-on-linkedin/
- L16 Buffer, best time to post on LinkedIn, 2026: https://buffer.com/resources/best-time-to-post-on-linkedin/
- L17 LinkedIn Help, brand partnership label, checked 2026-11-18: https://www.linkedin.com/help/linkedin/answer/a1627083
- L18 LinkedIn Help, posts "up to 3,000 characters", checked 2026-11-18: https://www.linkedin.com/help/linkedin/answer/a528176
- L19 Trade press, comment ranking August 2026 (secondary): https://almcorp.com/news/linkedin-comment-ranking-algorithm-update-august-2026/
- L20 Profile Relevance, reported 2026-11-09 via trade press; checked 2026-11-18 (original not opened)
- L21 LinkedIn Help, closed captions (pre-2025): https://www.linkedin.com/help/linkedin/answer/a552177
- L22 EU AI Act, Regulation (EU) 2024/1689, Article 50 (applies since 2026-08-02; unchanged by the amending Regulation (EU) 2026/1744): https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- L23 LinkedIn Engineering, serving top comments, 2017-09: https://engineering.linkedin.com/blog/2017/09/serving-top-comments-in-professional-social-networks
- L24 LinkedIn Help, post analytics and creator analytics: https://www.linkedin.com/help/linkedin/answer/a516971 and https://www.linkedin.com/help/linkedin/answer/a704175
