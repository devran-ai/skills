# Reddit
Built-in facts verified 2026-11-18. Each fact carries its source status (official, secondary, observed, unverified, skill default), and the platform check before each piece adds newer official changes. Every subreddit adds its own rules on top; read them on the day of posting.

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
Facts (official as quoted by secondary sources, unless marked):
- Subreddit rules sit on top of the site-wide Reddit Rules. Moderators set and enforce them; they can be stricter, never looser. [secondary, R1]
- Self-promotion principle: be "a Redditor with a website", not "a website with a Reddit account". [secondary, quoted wiki line, possibly outdated wording, R1]
- Spam is judged by behaviour and posting history, not intent, including accounts that mainly post links to things they own or benefit from. [secondary, quoted spam help page, R1]
- The 9:1 ratio is a heuristic, not a site-wide rule; some subreddits write it into their own rules. [secondary, R1]
- Bots and verification (2026-03-25): registered automated accounts get an [APP] label; human verification is asked only of accounts flagged as likely non-human. AI use is not banned sitewide; subreddit rules govern. [secondary, R3, checked 2026-11-18]
- A spam-policy wording reported in March 2026 adds "generative AI tools that may break Reddit or facilitate the proliferation of spam". [unverified, R2]
- Reddit reports blocking about 23M spam views and catching about 25k spammy posts and comments a day (July 2026). [secondary, R4]
- No site-wide AI-disclosure rule exists. In a 2025 study only about 3% of subreddits with rules had AI rules, the share roughly doubled between crawls, and larger subreddits were more likely to have one. Moderators cite content quality and enforce by spotting tells. [study, R5]
- Examples of tech-subreddit AI rules: AI-generated posts removed on sight in one large humour sub (2025); r/programming replaced a temporary LLM-topic ban with quality rules (2026); r/opensource bans projects made with, using or for AI (effective 2026-10-24). [secondary, R6, R7]
- Contributor Quality Score (CQS): a hidden reputation tier moderators can use in AutoModerator, often with karma and account-age gates; the formula is not published. [official r/modnews 2023, possibly outdated, R8] A newer CQS-based mod filter from late 2026 is unverified.
- Sorting: Hot (default), New, Top, Rising; comments default to Best, which lets new good comments rise. The descriptions come from old open-source code; the current feed is proprietary and personalised. [secondary, possibly outdated; details unverified]

Observed patterns:
- Posts that ask or answer a concrete problem (stack trace, flaky-test pattern, locator strategy, CI config) beat "check out my article" posts. Confidence: high.
- A full write-up in the post body, with an optional link at the end, survives far better than a bare link. Confidence: high.
- New or low-karma accounts are silently filtered by AutoModerator and CQS gates. Confidence: high.
- Cross-posting the same text to many subs within minutes triggers spam filters. Confidence: high.
- Text that reads like AI (generic structure, "Great question!", dash lists, no first-hand detail) gets called out, downvoted or reported, even where no rule bans it. Confidence: medium-high.
- Vendor or consultant flair, or a "disclosure: I work on <tool>" line, increases trust and reduces reports. Confidence: medium.
- Some QA subs remove link-only posts to your own blog and allow commercial tools only as a genuine mention. Confidence: medium (rules mirror, date unclear). [R9]
- An AMA works only when mods agreed in advance and the expertise is verifiable. Confidence: medium.

## Formats and limits
The composer is final: check every limit there before posting.
- Title: 300 characters; the feed shows about 80 before clipping. Status: unverified; no official page found; reported, check the composer. [R10]
- Title cannot be edited after posting; the body can. Status: observed.
- Text post body: 40,000 characters. Status: unverified; no official page found; reported, check the composer. [R10]
- Comment: 10,000 characters. Status: unverified; reported, check the composer.
- Markdown: available; the new-Reddit composer defaults to rich text, so switch it to Markdown mode. Tables, fenced code and quotes work; no syntax highlighting, no footnotes; spoilers use >!text!<; inline images in rich text only; old and new Reddit render some Markdown differently. Status: secondary. [R11]
- Flair: post flair often mandatory per sub. Status: observed.
- Link posts: often restricted per sub. Status: observed.

## Packaging: opening and title
- Titles are plain and literal: say what the post contains. No clickbait, no curiosity gap, no hype words. The title cannot be fixed later.
- Put the key terms in the first 80 characters.
- The first lines of the body state the problem and the answer with specifics (versions, config, error text, numbers).
- Write in first person with first-hand detail, including what failed.
- Example titles (placeholders):
  - "<tool> <version>: retries hid real failures in our CI. What we changed and what it cost"
  - "Question: has anyone run <tool> sharding on <ci> agents with <n> GB RAM?"

## Do / Avoid
Do:
- Read the sidebar rules and wiki today; search for duplicates.
- Lead with the problem and the concrete answer.
- Put the full value in the post; any link to your own write-up is optional and goes at the end.
- Disclose affiliation in plain words.
- Comment and help in the sub for weeks before posting anything of your own.
- Use the required flair; preview the Markdown.
- No emoji in titles or body and no emoji bullets (an emoji only if the author's voice guide allows it).
- Ask mods before an AMA or any recurring series.

Avoid:
- Link drops; the same post in several subs; your own link in every comment.
- Undisclosed affiliation; asking for upvotes; vote coordination.
- AI-generated text posted as your own, especially in subs with AI rules.
- Clickbait titles.
- Posting from a new account straight into a strict sub.
- Arguing with mods in public; use modmail.

## Hashtags, links, mentions
- Hashtags: Reddit documents no hashtag system; the skill adds none.
- Links: the body must stand alone without the link. One optional link at the end; never your own link in every comment. Many subs restrict link posts or ban links to a vendor's site, blog or training. [observed, R9]
- Self-promotion is judged by history: if most of the account's activity is links to things the author owns or benefits from, it reads as spam. [secondary, R1]
- Mentions: no official source found; follow the subreddit's rules.

## Disclosure
- Commercial or employer connection: plain words in line 1 of the post or comment, for example "Disclosure: I work at <employer>, which sells <tool>." or "Ad: <vendor> paid me to test <tool>." Use Reddit's brand-affiliate or paid-partnership tool where it is offered (unverified; Content Policy wording not fetched). Flair can add to this, never replace it. [R12]
- Readers of one post may never see the profile, so a bio line is not enough. [R12]
- AI: no site-wide rule. Read each subreddit's AI rule today; some require disclosure, some remove AI-generated posts or ban AI topics. If AI drafted substantial parts and the sub's norms ask for it, say so. [R5, R6, R7]
- Undisclosed AI comments at scale led to bans and formal legal demands from Reddit in the 2025 r/changemyview research case. [secondary, R13]
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md.
- Information, not legal advice; for anything beyond this, check with the employer or a lawyer.

## Replies and the first hour
- The original poster's replies carry an OP marker. Users expect the OP to engage; an OP who does not, or who uses promotional language, loses trust. [secondary, R14]
- Comments sort by Best, so a good new answer can still rise. [secondary]
- Block time to answer comments in the first 2-3 hours. Confidence: observed; Reddit documents no first-hour signal.
- Replies can be as long as the substance needs; formatting and steps are welcome. [R14]
- One concrete detail per reply; no new numbers or claims that the post did not verify; corrections in the open, with an edit note in the post.
- Disagreement with moderators goes to modmail, never into the thread.

## Measurement
- Comment quality and saves, plus profile or link clicks. [observed]
- Post insights on views and shares are reported (unverified); check the current UI.
- Compare with the author's own previous posts in the same sub; one change at a time.

## Pre-posting checklist
Lint (errors): banned phrases; no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: any hashtag (Reddit does not use them); title over 300 or body over 40,000 characters (unverified, check the composer); built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] Platform check run today, or "Platform check not run; built-in facts last verified 2026-11-18" stated.
- [ ] Subreddit rules, sidebar and wiki read today: self-promotion, AI, link and flair rules.
- [ ] Account history: recent, genuine activity in this sub; not a new account in a strict sub.
- [ ] Full answer in the post body; it stands alone without the link; link, if any, at the end.
- [ ] Title plain and literal, key terms in the first 80 characters, at most 300 characters; checked twice, since it cannot be edited.
- [ ] Affiliation disclosed in plain words in line 1.
- [ ] Concrete specifics present: versions, numbers, error text, what failed.
- [ ] Wording is the author's own; AI use disclosed if the sub asks for it.
- [ ] Markdown previewed (code blocks, tables); correct flair set.
- [ ] No client names, hosts or ticket IDs; codenames or "a client in <industry>".
- [ ] Time blocked to answer comments.

## Official sources for the platform check
- redditinc.com/policies (Reddit Rules, Content Policy; blocks automated reading; when it blocks fetching, a search snippet may only point to a possible change: report it as "unconfirmed (search snippet only)" and do not let it shape the draft as a fact)
- support.reddithelp.com (Reddiquette, spam, self-promotion; blocks automated reading; same snippet rule)
- redditinc.com/blog (company announcements)
- reddit.com/r/reddit and reddit.com/r/modnews (admin announcements; blocks automated reading; same snippet rule)
- The target subreddit's rules and wiki pages: read by the author on the day of posting.

## Sources
- [R1] Self-promotion rules summary, 2026 (observed), read 2026-11-17: https://redship.io/blog/reddit-self-promotion-rules-2026 ; Reddiquette (blocks automated reading): https://support.reddithelp.com/hc/en-us/articles/205926439-Reddiquette ; Reddit Rules (blocks automated reading): https://redditinc.com/policies/reddit-rules
- [R2] r/TheoryOfReddit post on the March 2026 spam wording, April 2026 (mirror, unverified): https://r.datuan.dev/r/TheoryOfReddit/comments/1so7y5q/who_actually_wrote_this/
- [R3] Bot labels and human verification, 2026-03-25/26: https://www.techspot.com/news/111836-reddit-cracks-down-bots-new-labels-human-verification.html ; https://www.helpnetsecurity.com/2026/03/26/reddit-human-verification-changes/ ; TechCrunch, Reddit bots new human verification requirements, 2026-03-25 (techcrunch.com), rechecked 2026-11-18
- [R4] AI spam enforcement, July 2026: https://engadget.com/2208616/reddit-to-combat-ai-with-more-ai ; https://ppc.land/reddit-bots-threaten-ad-quality-heres-how-the-platform-fights-back/
- [R5] AI Rules? Characterizing Reddit Community Policies Towards AI-Generated Content, CHI 2025: https://arxiv.org/html/2410.11698v3
- [R6] r/opensource AI ban, October 2026: https://www.techrepublic.com/article/news-reddit-opensource-ai-ban-developers/ ; https://www.theregister.com/a/5305392
- [R7] r/programming LLM rules, 2026: https://www.tomshardware.com/tech-industry/artificial-intelligence/the-largest-programming-community-on-reddit-just-banned-all-content-related-to-ai-llms-r-programming-is-prioritizing-only-high-quality-discussions-about-ai
- [R8] CQS for all mods, r/modnews, September 2023 (mirror): https://lr.vern.cc/r/modnews/comments/16is6dh/contributor_quality_score_available_to_all/
- [R9] r/softwaretesting rules (mirror, date unclear): https://redlib.hbubli.cc/r/softwaretesting
- [R10] Character limits, 2026 (no official page found; unverified), read 2026-11-17: https://typecount.com/blog/reddit-post-character-limit
- [R11] Reddit Markdown support, read 2026-11-17: https://www.markdownguide.org/tools/reddit/
- [R12] FTC Endorsement Guides FAQ (profile is not enough; first-line wording), undated, read 2026-11-17: https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking ; CAP/CMA Influencers' guide, October 2026: https://www.asa.org.uk/resource/influencers-guide.html
- [R13] NBC News, r/changemyview AI experiment, April 2025: https://www.nbcnews.com/news/rcna203597 ; 404 Media, legal demands: https://404media.co/reddit-issuing-formal-legal-demands-against-researchers-who-conducted-secret-ai-experiment-on-users
- [R14] Reply practice notes, 2026-11-17 (OP marker per r/reddit announcement 2024-05-14, seen via mirror; reply-length guidance unverified; no URL recorded for the announcement).
- Checked 2026-11-18: Reddit verification and AI scope; EU AI Act Article 50 application (Regulation (EU) 2024/1689, unchanged by the amending Regulation (EU) 2026/1744): https://eur-lex.europa.eu/eli/reg/2024/1689/oj
