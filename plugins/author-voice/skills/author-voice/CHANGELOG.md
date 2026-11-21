# Changelog

## 2.0.3 LTS - 2026-11-21
- Documentation: claude.ai upload steps updated to the Plugins page (observed 2026-11-21). No behaviour change.


## 2.0.2 LTS - 2026-11-20
- NOTICE.txt: non-affiliation statement and trademark attribution, so the standalone skill ZIP carries them too. No behaviour change.
- Attribution: `NOTICE.txt` names Devran as maintainer. No behaviour change.
- `metadata.reviewed` is now 2026-11-20. No behaviour change.
- INSTALL.md rewritten for the channels of this repository (marketplace, plugin ZIP, skill ZIP upload where offered); the instructions for the earlier private installer packages are removed, and a short upgrade note points to `docs/migration.md`. The statement about the 1.4.0 line is removed.

## 2.0.1 LTS - 2026-11-19
- Documentation: claude.ai menu paths updated to Anthropic's Help Center (checked 2026-11-19): upload with Customize > Skills, "+", "+ Create skill", "Upload a skill"; code execution is "Code execution and file creation"; on Team and Enterprise an owner enables it in Organization settings > Plugins & skills, Policy tab. No behaviour change.

## 2.0.0 LTS - 2026-11-18
Long-term support release, supported for 12 months from 2026-11-18. author-voice 1.4.0 LTS keeps its announced support until 2027-11-17 (security and correctness fixes); new features come in 2.0.x.
- Eleven channels: LinkedIn, blog (with Medium, Dev.to and Hashnode cross-posts), X, Instagram, YouTube, TikTok, Threads, Facebook, Reddit, Bluesky (with Mastodon) and email newsletters, one reference file each, every platform fact with its source status and verification date.
- Five modes: setup (profile, voice capture from your own pre-AI samples with a blind check), write, reply (comments on your own posts, as the post owner), review and plan (pillars, ideas, cadence, a light look at pasted analytics).
- Platform check, on by default: before writing for a channel, a short search of that platform's official sources; findings are shown as dated notes and never change the built-in limits. "Draft only" skips it; without web search the answer says so.
- Built-in, dated platform facts (`assets/platform-facts.json`) with a status for each value (official, secondary, observed, unverified, or skill default). Lint fails a draft only on limits marked official or secondary; the others give warnings.
- `scripts/lint.py` (standard library, no network): errors for limits, banned phrases, Unicode bold, emoji bullets, personal-data patterns and a missing disclosure; warnings for AI-sounding patterns, dashes, long sentences, glossary spellings and look-alike replies.
- Style defaults changed after research: dashes rationed, not banned; the first line states a concrete claim, never clickbait; at most one specific closing question; LinkedIn hashtags 0 to 3 (LinkedIn's own recommendation) instead of up to five. Emoji stay out of posts unless the author's voice guide shows the author uses them.
- New references: voice and craft, disclosure (information, not legal advice), QA and test automation glossary, profile template with a voice guide, review rubric with a "needs approval" checklist.
- Every 1.4.0 accuracy, privacy, language and no-publishing rule is kept, including the sentence-by-sentence claim check before every delivery; never publishing now also covers scheduling tools and browsers. A limit is stated as a fact only when it is official or checked that day.
- Optional data folder where files persist (`${CLAUDE_PLUGIN_DATA}/author-voice/` with the plugin, otherwise `~/.config/author-voice/`) for same-day platform-check notes and a posted log.

## 1.4.0 LTS - 2026-11-17
- LinkedIn headlines: short, factual, no limit stated unless checked.
- Profiles: a minimal three-line profile; advice to paste it per chat or keep it in a Project, since Claude does not keep it between chats. Example count aligned to two or three.
- Language rule written as two short bullets; no change in behaviour.
- Removed the reference to an older private skill; INSTALL covers Windows, Team/Enterprise and support.

## 1.3.0 LTS - 2026-11-04
- Publishable text and conversation in English by default; the author profile or the request can name another language, and the skill no longer stops to ask.
- Platform and engineering terms as practitioners and official documentation write them.
- The independent reviewer receives the style sections it checks against; banned phrases apply by meaning in every language; no About-section length is given without checking LinkedIn's current limit.

## 1.2.0 LTS - 2026-11-04
Long-term support release for sharing. Earlier versions were pre-release.

- Writes, edits and reviews LinkedIn posts, About sections and technical blog articles in the user's own voice, from facts the user supplied. No personal profile is bundled: the user supplies one, or the skill asks once for role and audience.
- Accuracy rules that cannot be switched off: no invented experience, metric, credential, source, link, quote or cause; claim check sentence by sentence before delivery; private identifiers in error strings are neutralised.
- Style defaults the user can change: banned phrases, no dashes, no bold or emoji, no stated seniority, channel rules for LinkedIn, About sections and blogs. Publishing language follows the profile or the request.
- Review mode: an independent subagent where the host offers one, otherwise a labelled self-review; at most two revision rounds. Never publishes.
- Licensed under the Apache License 2.0 (`LICENSE.txt`); attribution in `NOTICE.txt`. Sharing conditions in `INSTALL.md`.
