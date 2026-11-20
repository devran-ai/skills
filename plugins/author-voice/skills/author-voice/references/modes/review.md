# Review

Use when the user asks for a review, a careful or editorial pass, or a check of their own draft, and before delivering anything in references/disclosure.md "Needs approval".

## Independent review (Claude Code, Cowork)
If a subagent tool is available, give the review to a fresh subagent (the `post-reviewer` agent when the plugin is installed; otherwise a general subagent on the conversation's model). Independence comes from the fresh context, not from a different model. Pass:
- the draft and the channel;
- only the notes and sources the review needs, with client names, private identifiers and secrets replaced by the same placeholders everywhere (tell it placeholders such as `<client>` are deliberate);
- references/review-rubric.md, references/voice-and-craft.md "Style defaults" and the channel file;
- the lint output if lint ran.
Tell it to read only and return findings and a verdict, not a rewrite.

## Self-review (chat, desktop, mobile)
Without a subagent tool, review in a second pass with the same rubric and say: "Self-review, not an independent review."

## After the review
1. Fix blocker and material findings; decide minor ones with a reason.
2. Review the new version once more. At most two revision rounds; then report what is still open instead of looping.
3. Start the answer with the verdict line, exactly `Verdict: READY`, `Verdict: REVISE` or `Verdict: NEEDS INPUT` (the verdict on the user's draft, before any fix). Then the findings, the revised text with a short list of what changed, and the "needs approval" checklist if it applies.
A review never publishes, never adds facts, and is not an employer or legal approval.
