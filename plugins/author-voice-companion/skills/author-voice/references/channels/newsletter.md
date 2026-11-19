# Newsletter
Built-in facts verified 2026-11-18. Each fact carries its source status (official, secondary, observed, unverified, skill default), and the platform check before each piece adds newer official changes. Covers email newsletters on Substack, LinkedIn newsletters, beehiiv and Buttondown.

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
There is no feed ranking for the issue itself: it reaches subscribers if it lands in the inbox, and the list grows through the platform's network features.

Official facts:
- Gmail sender rules: spam rate is calculated daily; keep it below 0.1% and never let it reach 0.3%. Bulk senders (about 5,000+ messages a day to personal Gmail accounts) need SPF, DKIM and aligned DMARC, plus one-click unsubscribe for marketing mail; bulk status is permanent. Enforced since February 2024, still current. [N1]
- Outlook.com, Hotmail and Live (from 2025-05-05): senders of more than 5,000 a day must pass SPF, DKIM and DMARC; sources conflict on whether non-compliant mail goes to Junk or is rejected. [N2, N3] Yahoo set equivalent rules (secondary).
- The platform handles DNS for its own sending domain; the author handles it for a custom domain.
- Substack (2024-07-11, possibly outdated): writers who post "three or more thoughtful notes during the week they launch" gain 50% more subscribers; the app and network drive 50% of new free and 30% of new paid subscriptions. [N4]
- Substack recommendations: endorsed publications appear in the subscribe flow and on the profile; the dashboard shows subscribers gained through them. [N5, pre-2025, details via secondary]
- LinkedIn newsletters: access needs more than 150 followers and/or connections, recent original posts and good standing. Each edition sends subscribers a notification and an email (default settings); the first edition invites the whole network to subscribe. [N6]
- beehiiv: free recommendations on all plans; paid recommendations (formerly Boosts) are paid per verified subscriber; Email Boosts were deprecated on 2026-04-10. [N7]
- Buttondown is Markdown-native; every send includes a plain-text version formatted as Markdown. [N8]

Observed patterns:
- Consistency (same day, same cadence) builds habit and trust more than frequency; weekly or biweekly is common for solo professionals. beehiiv data show weekly sending rising from 37.9% (2024) to 65.62% (2025). Confidence: medium-high. [N9]
- On Substack, Notes plus cross-recommendations are the main growth engines; creators self-report 40-70% of growth from them. Confidence: low-medium (anecdotal).
- The LinkedIn first-edition reach spike happens once; plan a strong first issue. Confidence: medium.
- One main idea per issue, then short "also" items, scans well on mobile. Confidence: medium.

## Formats and limits
The composer is final: check every limit there and send a test before the real send.
- Subject line: up to 100 characters in Litmus Builder, 50 as best practice; mobile shows roughly 35-45 characters. Status: secondary (email-testing vendor, not the sending platform). [N10]
- Preview text: up to 200 characters in Litmus Builder, 90 as best practice. Set it explicitly. Status: secondary. [N10]
- Gmail clips messages over about 102 KB of HTML (code size, not images); some report lower thresholds on mobile; aim for about 80 KB. Status: secondary, possibly outdated source. [N11]
- LinkedIn newsletter setup: name about 30 characters, description about 120 characters, a frequency label. Status: secondary. [N6]
- Markdown: Buttondown native; Substack and beehiiv use rich editors. Status: official. [N8]
- Footer with an unsubscribe link and an authenticated sending domain. Status: official for bulk senders. [N1]

## Packaging: opening and title
- The packaging is the subject line plus the preview text, read together in the inbox.
- Subject: specific, names the outcome or problem, key term first, aim for 50 characters or fewer. Specific beats clever for professional readers. Confidence: medium.
- Preview text continues the subject, never repeats it. Unset preview text leaks "View in browser" or navigation text. Confidence: high. [N10]
- The body opens with the one main idea or finding near the top, from the author's own facts; no clickbait that the body does not deliver.
- Example pairs (placeholders):
  - Subject: "Why <tool> retries hide real failures" / Preview: "One config change, what it cost, and the check I run now."
  - Subject: "<n> weeks of flaky-test data from <team>" / Preview: "The two causes that mattered and the one that did not."

## Do / Avoid
Do:
- Fix one cadence and a send day; state it on the sign-up page.
- One clear idea per issue near the top, with headings, short paragraphs and one primary call to action.
- Use a custom domain with SPF, DKIM and DMARC aligned on beehiiv, Buttondown or similar tools. [N1, N2]
- Keep the HTML light and test with images off and in dark mode.
- Add alt text; descriptive link text (not "click here"); real headings; high contrast. [N12]
- Substack: post Notes during launch week and recommend peers in the niche. [N4, N5]
- LinkedIn: make the first edition strong; it invites the whole network once. [N6]
- No emoji in subject lines, preview text or body (an emoji only if the author's voice guide allows it).

Avoid:
- Buying or importing lists without consent (drives spam complaints).
- Irregular bursts after long silences.
- Image-only emails and text inside images.
- Repeating the subject line in the preview text.
- Link-heavy issues (spam signal, low clicks per link).
- Clickbait subject lines the body does not deliver.
- Judging success by open rate.

## Hashtags, links, mentions
- Hashtags: not used in email newsletters; the skill adds none.
- Links: few and purposeful, one primary call to action; descriptive link text. Link-heavy issues are a spam signal. [observed; N12]
- Affiliate links: "(paid link)" right next to the link; "affiliate link" alone is inadequate per the FTC FAQ. [N13]
- Mentions: on Substack, recommending a peer publication is the native way to point readers elsewhere. [N5]

## Disclosure
- Commercial or employer connection: no partnership toggle for newsletters is documented by the platforms. Put "Ad:" / "#ad" or plain words in line 1 of the issue, or in line 1 of the sponsored section, before any sponsored link. Example: "Ad: this section is paid for by <vendor>." or "Disclosure: I work at <employer>, which sells <tool>." [N13, N14]
- Never hide the disclosure in the footer or behind a link; readers of one issue may never see the about page. [N13]
- Substack AI note: since 2026-07-21 Substack offers an AI detection scan built with Pangram. Readers can scan posts, Notes and comments for an estimated human-vs-AI share; it is an opt-in estimate, not a public label, and writers can disable it after a first scan. Writers can add an optional "AI author's note". Substack says detection is imperfect. [N15, checked 2026-11-18]
- Disclose AI use where Substack's note or the reader expectation applies, or where AI drafted substantial parts. Never tune text to a detector.
- EU: Article 50 of the AI Act, Regulation (EU) 2024/1689, applies since 2026-08-02 (unchanged by the amending Regulation (EU) 2026/1744): AI-generated text published to inform the public on matters of public interest is disclosed unless a person reviewed it and holds editorial responsibility; realistic AI images, video and audio (deepfakes) are disclosed. Details: references/disclosure.md.
- GDPR consent applies to sign-ups; double opt-in is customary in NL and DE (unverified as legal advice).
- Information, not legal advice; for anything beyond this, check with the employer or a lawyer.

## Replies and the first hour
- There is no first hour: no feed ranks the issue.
- Replies to an issue are private email; treat them as DMs. Answer fully and privately; quote a reply publicly only with the sender's permission. [N16]
- A reply prompt is optional. If used, it is one specific question the author wants answered (the style defaults in references/voice-and-craft.md), never a general request to reply. Replies may help deliverability, because mailbox providers are reported to treat them as a positive signal. Confidence: medium; mechanism unverified.
- Comments on Substack or LinkedIn newsletter pages follow the post-owner rules: one concrete detail, at most one question, no new claims, corrections in the open with a dated correction note in the issue.

## Measurement
- Measure clicks, replies, unsubscribes, complaint rate and net list growth, not opens.
- Apple Mail Privacy Protection (since September 2021) pre-loads images and inflates opens; Apple accounts for about 45-58% of opens in Litmus figures. Opens are directional only. [N17]
- Vendor benchmarks (MailerLite 2025, 3.6M campaigns, medians): all industries click 2.09%, unsubscribe 0.22%; consulting click 2.41%; software click 1.15%. Opens shown there are inflated. [N18]
- beehiiv-only data: automation click-through 13.48% against 4.59% for regular posts. [N9]
- Compare against the author's own previous issues; change one variable at a time.

## Pre-posting checklist
Lint (errors): banned phrases; no Unicode bold; no emoji or symbol bullets; no email, phone, IBAN, IP or internal host patterns; a disclosure early in the post when it names a vendor listed in the profile.
Lint warnings and judgement: subject over 100 or preview over 200 characters (Litmus Builder limits, not sending-platform limits; run lint with --field subject or --field preview); any hashtag (newsletters do not use them); built-in facts older than 90 days; filler words, dashes, long sentences, more than one closing question, spelling; AI-sounding patterns, look-alike drafts, glossary spellings.
Author items:
- [ ] Platform check run today, or "Platform check not run; built-in facts last verified 2026-11-18" stated.
- [ ] Subject specific, key term first, aim 50 characters or fewer; preview text written (aim 90 or fewer) and adds information.
- [ ] One main idea; first-hand detail; one primary call to action.
- [ ] Alt text, descriptive links, headings; readable with images off and in dark mode.
- [ ] HTML under about 100 KB; test send to Gmail, Apple Mail and Outlook.
- [ ] Unsubscribe link and footer present; sending domain authenticated.
- [ ] Commercial or employer tie disclosed in line 1 of the issue or section; "(paid link)" next to affiliate links.
- [ ] AI-use note added if AI drafted substantial parts.
- [ ] No client names or confidential data; codenames or "a client in <industry>".
- [ ] Sent on the planned cadence day; review clicks, replies and unsubscribes afterwards.

## Official sources for the platform check
- support.substack.com and on.substack.com (Substack help and product posts)
- linkedin.com/help (newsletters, answer a522525)
- beehiiv.com/support (beehiiv help)
- docs.buttondown.email (Buttondown docs)
- support.google.com/a/answer/14229414 (Gmail sender guidelines)

## Sources
- [N1] Google, Email sender guidelines FAQ, rules from 2024-02, read 2026-11-17: https://support.google.com/a/answer/14229414
- [N2] Microsoft Tech Community, Outlook requirements for high-volume senders, 2025-04-02: https://techcommunity.microsoft.com/blog/exchange/strengthening-email-ecosystem-outlooks-new-requirements-for-high-volume-senders/4399730
- [N3] dmarcian, Outlook enforcement detail (secondary), read 2026-11-17: https://dmarcian.com/microsoft-enforces-spf-dkim-dmarc/
- [N4] Substack, How publishers are using Notes to grow, 2024-07-11: https://on.substack.com/p/how-publishers-are-using-notes-to-grow
- [N5] Substack, Recommendations launch (pre-2025), read 2026-11-17: https://on.substack.com/p/recommendations
- [N6] LinkedIn Help, Newsletters, read 2026-11-17: https://www.linkedin.com/help/lms/answer/a522525
- [N7] beehiiv support, Boosts to paid recommendations, April-July 2026: https://www.beehiiv.com/support/article/41790356251159-boosts-to-paid-recommendations-what-changed
- [N8] Buttondown docs, Using Markdown, read 2026-11-17: https://docs.buttondown.email/using-markdown
- [N9] beehiiv, State of Newsletters 2026 and 2025 report (vendor data): https://www.beehiiv.com/blog/the-state-of-newsletters-2026 ; https://www.beehiiv.com/blog/2025-state-of-email-newsletters-by-beehiiv
- [N10] Litmus Help, subject line and preview text, read 2026-11-17: https://help.litmus.com/article/397-edit-your-emails-subject-line-and-preview-text
- [N11] Litmus, keeping Gmail from clipping (marked 2+ years old), read 2026-11-17: https://www.litmus.com/blog/how-to-keep-gmail-from-clipping-your-emails
- [N12] Litmus, Ultimate guide to accessible emails, 2026: https://www.litmus.com/blog/ultimate-guide-accessible-emails
- [N13] FTC, Endorsement Guides FAQ, undated, read 2026-11-17: https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
- [N14] CAP/CMA Influencers' guide, October 2026 edition: https://www.asa.org.uk/resource/influencers-guide.html
- [N15] Substack AI detection, July 2026: https://thenextweb.com/news/substack-pangram-ai-detection-claudefishing ; https://www.netinfluencer.com/substack-launches-ai-detection-tools-with-pangram-to-flag-ai-generated-content/ ; scope refined 2026-11-18 from Engadget and NPR/KUNC, 2026-08-12 (no URL recorded)
- [N16] Reply practice notes, 2026-11-17 (newsletter replies as private email; no platform source).
- [N17] Litmus, Email client market share, read 2026-11-17: https://www.litmus.com/email-client-market-share
- [N18] MailerLite, 2025 email benchmarks, 2025-12-03: https://www.mailerlite.com/blog/compare-your-email-performance-metrics-industry-benchmarks
- Substack content guidelines ("vehemently anti-spam"), read 2026-11-17: https://substack.com/content
- Checked 2026-11-18: Substack Pangram scope; EU AI Act Article 50 application (Regulation (EU) 2024/1689, unchanged by the amending Regulation (EU) 2026/1744): https://eur-lex.europa.eu/eli/reg/2024/1689/oj
