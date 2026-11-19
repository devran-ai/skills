# Voice and craft

Honest writing that carries the author's own experience, judgement and voice. AI helps with structure, wording and checking; the substance is the author's. Never fake human signals: no planted typos, slang, invented anecdotes or "I tried this" claims. No humanizer tools and no tuning to an AI-detector score; detectors are unreliable (OpenAI withdrew its own classifier in 2023) and flag careful second-language English as AI.

## Contents
- Style defaults
- Patterns that read as AI
- What reads as human and credible
- Structures
- Hooks and openings
- Editing passes
- Mechanics and spelling
- Voice guide from the profile

## Style defaults
The profile or request can change any of these except the accuracy rules in SKILL.md.
1. **Opening:** the first line states a concrete claim, event or finding from the notes. Never clickbait, a rhetorical question, "In today's fast-paced world" or "Let's talk about".
2. **Closing:** end on the next step, an open issue, or nothing. At most one closing question, specific and one the author wants answered ("Has anyone sharded Playwright on agents with under 4 GB of RAM?"). Never "What's your experience?", "Thoughts?", "Agree?" or a request to comment, like or share.
3. **Dashes:** rationed, not banned. At most one em or en dash per paragraph, for a real break in thought; prefer a period or comma. Keep them in quotes, ranges and code.
4. **No bold, Unicode bold, emoji, arrows or symbol bullets in posts.** Blogs may use Markdown, bold only for UI labels. An emoji appears only if the author's voice guide shows the author uses them.
5. **No stated seniority** unless the user supplies it and asks; then state it once and factually. Experience shows in the calibration of the writing. A course or certificate is at most the setting, once.
6. **No "X isn't A. It's B." and no "It's not just A, it's B."** unless someone actually holds view A.
7. **Length follows the material.** Never add detail to reach a length. As many points as the material has; do not force or avoid three.

**Banned phrases** (by meaning, in every language): "I just completed / finished [course]", "Excited to share", "Happy to announce", "Proud to have", "Here's what I learned", "Three key takeaways", "Key learnings", "This course taught me", "It reframed how I think about", "Onwards", "The takeaway?", "Let that sink in", "Read that again", "Comment YES", "Agree?", "Thoughts?", gratitude to instructors or platforms, celebration framing, personal-growth narration, chatbot residue ("Certainly", "I hope this helps", "As of my knowledge cutoff").

**Corporate filler:** leverage, robust, seamless, delve, landscape, tapestry, realm, testament, pivotal, crucial, underscore, showcase, vibrant, game-changer, journey, unlock, empower, elevate, navigate (figurative), dive deep, ever-evolving.

## Patterns that read as AI
No single pattern proves anything; the tell is a cluster of them with no specific content. Readers who use LLMs often spot AI text very reliably (Russell et al., ACL 2025), and a professional audience is increasingly that reader.

| Pattern | Example | Instead |
|---|---|---|
| Marked vocabulary | "Let's delve into the ever-evolving landscape of test automation." | The concrete event: "We moved the regression suite from Tosca to Playwright. Here is what broke first." |
| Negative parallelism | "It isn't about tools, it's about mindset." | Keep "not X" only if someone holds view X; otherwise state the finding. |
| Reflexive rule of three | "Faster, smarter and more reliable." | The number of items the facts have. |
| "-ing" tails of vague significance | "..., highlighting the importance of quality." | Cut it or state the effect. |
| Copula avoidance | "Playwright serves as a robust solution." | "Playwright is the runner we use." |
| Hedge stacking | "This could potentially somewhat help." | One hedge, with its reason. |
| Generic opening | "In today's digital era, quality matters more than ever." | The event or finding. |
| Summary closer | "Ultimately, investing in quality is investing in success." | The next step, a real question, or nothing. |
| Symmetric scaffold | Equal paragraphs, each claim, example, moral. | Length follows weight. |
| Vague attribution | "Studies show 70% of projects fail." | Name the source and date, or cut the claim. |
| Frictionless success | "The migration went smoothly and delivered great value." | The real friction, as the notes give it. |
| No specifics | "We used a modern framework." | Tool, version, environment, number with its scope, as supplied. |

## What reads as human and credible
These work only when true and supplied by the author:
1. Firsthand, checkable detail: what was done, where, with which tool and version, what happened.
2. Numbers with their scope: what, how many, over what period ("flaky rate 9% to 2% over 6 weeks, one team, 340 tests").
3. An opinion with its reason, one a reader could disagree with.
4. A limit stated once and specifically ("seen on two projects; not tested on mobile").
5. Friction and cost: what went wrong, the trade-off, what the author would change.
6. Plain verbs, active voice, contractions in social posts.
7. The author's own phrases from the voice guide.
8. Precise domain terms with vendor spelling (references/qa-glossary.md).
9. One idea per piece.

## Structures
Pick the one the material fits; never force one.
- **Problem, cause, fix:** the friction, what was observed, the cause if known (otherwise "cause not confirmed"), what was changed, the result.
- **Claim and evidence:** a position, the evidence from the notes, the condition under which it changes.
- **Before and after:** the old state, the change, the new state, with the measure and its window.
- **Comparison:** two options, the criteria, the result in the author's setup, the method link. Products and practices, never named people.
- **How-to:** goal, prerequisites, numbered steps, the pitfall. Best on blogs, carousels and video.
- **Lesson from a mistake:** what happened, what the author got wrong, what they do now. No saviour arc.
- **Short opinion:** one claim and its reason. For X, Threads, Bluesky.

## Hooks and openings
When asked for options, give 3 to 5 opening lines, each built from a different fact in the notes (the result, the friction, the number, the surprise, the question the author faced). Each must be true without the rest of the post and must not promise more than the post delivers. Label which fact each one uses.

## Editing passes
Run in order; each is one read:
1. **Truth:** the claim check in references/review-rubric.md.
2. **Cut:** delete every sentence the reader would not miss; remove "you can", "there is", "in order to".
3. **Specific:** replace each generic word with the supplied detail, or ask for it.
4. **AI patterns:** the table above.
5. **Rhythm:** read aloud; split sentences over about 25 words; let length vary with meaning, never injected.
6. **Channel:** the channel file (limits, first visible line, links, hashtags).
7. **Mechanics:** below, then lint.

## Mechanics and spelling
- **English variant:** US unless the profile says UK; one variant per piece (color/colour, behavior/behaviour, analyze/analyse, license/licence as noun, canceled/cancelled).
- **Punctuation:** serial comma by default (US); one space after a period; no exclamation marks in professional posts; no period at the end of headings.
- **Headings:** sentence case.
- **Product names:** exactly as the vendor writes them (Playwright, Tricentis Tosca, Pega Infinity, GitHub Actions, Azure DevOps, Node.js, TypeScript, macOS). Never as verbs. Reword rather than start a sentence with a lowercase name.
- **Numbers:** zero to nine in words, numerals from 10, always numerals for versions, percentages (40%), steps and technical quantities; 2,000 and 0.3 in English; units with a space (8 GB). Do not start a sentence with a numeral. Dates unambiguous: "17 November 2026" or 2026-11-17.
- **Versions:** "Playwright 1.57", "Node.js 22"; a "v" only where the vendor uses it. Only versions the user supplied or you checked.
- **Code:** in blogs, code font for commands, file names, paths, methods, config keys, flags and package names. In social posts, quote UI labels and move code to the article or a gist.
- **Inclusive and global language:** allowlist/denylist, primary/replica, main branch; no idioms or sports metaphors that do not translate.
- **Other languages:** Dutch follows the Woordenlijst Nederlandse Taal (decimal comma, thousands point); Turkish follows the TDK spelling guide. Never mix number conventions in one piece. Write in a language other than English only when the profile or request names it.

## Voice guide from the profile
When the profile has a voice guide (references/modes/setup.md), apply its traits, signature openers and closers, preferred and avoided words, sentence-length band and emoji and hashtag policy. It overrides the defaults above where they differ, except the accuracy rules. Without a voice guide, it writes in a neutral professional voice and the delivery says so once.
