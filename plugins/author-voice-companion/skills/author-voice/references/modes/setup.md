# Setup: profile and voice capture

No installation or connection is needed to write. Setup calibrates the writing to the author's own voice.

## First ten minutes (for a new user or colleague)
1. Ask for the minimal profile: role, audience, content language. Offer the template in references/profile-template.md for the rest; every field is optional.
2. Ask for 5 to 15 pieces the author wrote before using AI tools, unedited by others (posts, articles, emails meant for colleagues). Fewer is fine; more samples give a closer match.
3. Ask which channels they post on and how often.
4. Ask for the employer's social-media policy summary (or "none"), clients or topics that need approval, and anything never to disclose.
5. Build the voice guide (below), show it, and ask for corrections.
6. Tell the user where to keep it: in chat, paste it at the start of a conversation or keep it in a Project's knowledge; in Claude Code, a file they name (for example `~/.config/author-voice/profile.md`), never inside the skill or plugin folder.

## Voice guide
From the samples only, never from assumptions. Each trait cites a short quote from a sample as evidence.
- 3 or 4 traits as "this, not that" pairs (for example "direct, not blunt").
- Tone on four dimensions: formal or casual, serious or funny, respectful or irreverent, matter-of-fact or enthusiastic.
- Typical openings and closings the author uses.
- Preferred words and phrases; words the author never uses.
- Sentence length: short, mixed or long, with a typical range.
- Person: I, we or you; how often they ask questions.
- Punctuation habits: dashes, parentheses, lists, line breaks.
- Emoji and hashtag habits per channel.
- English variant (US or UK) and number style.
- Two annotated example passages.
Record how many samples it was built from ("built from N samples"); with fewer than five, suggest adding more for a closer match.

## Blind check
With at least five samples: write a short piece on a topic from one held-back sample, then show the author the real passage and the draft without labels and ask which is theirs. If the draft is spotted at once, ask what gave it away and add that to the guide. Report the result; never claim a match.

## Updating
Update the profile or voice guide only from the author's own edits or answers, and only after showing the proposed change and getting a yes. Approval of a voice guide is not consent to publish anything. Suggest a fresh sample every six months; voice drifts.

## Logs (Claude Code and Cowork only)
If the user wants it, keep a posted log (date, channel, link, topic, one note on how it did) as `posted-log.md` in the data folder named in SKILL.md "Data folder". Nothing is kept in chat between conversations; say so.
