# Evidence behind the design

Read this only when the user asks why the workflow works this way, or wants to change a rule. Anthropic sources re-read on 2026-11-19; figures are as reported by each source. **Published** = stated by Anthropic in the cited page. **Inference** = this skill's reading of those pages plus local measurement; marked as such below. Anthropic's internal configurations are not public, and nothing here claims to know them.

## Anthropic sources (published)

- **How we built our multi-agent research system** (engineering post, 2025-06-13) — anthropic.com/engineering/multi-agent-research-system. Agents ≈ 4x chat tokens; multi-agent ≈ 15x. Opus lead with Sonnet subagents beat a single Opus agent on breadth-first research (by 90.2% on Anthropic's internal research eval, which is not published and has not been replicated). Most coding tasks have fewer truly parallelizable pieces. Early failures: many subagents for simple queries; agents judge effort poorly, so explicit scaling rules went into the prompt (1 agent for simple fact-finding, 2–4 for comparisons, 10+ for complex research); 3–5 subagents in parallel. Briefs need objective, output format, tools, boundaries. Subagents store outputs in files and pass lightweight references.
- **Building effective agents** (2024-12-19) — anthropic.com/research/building-effective-agents. Simplest solution first; add complexity only when it improves outcomes. Routing example: easy work to a small model, hard work to a larger one. Evaluator loops only with clear criteria; agents need ground truth and stopping conditions.
- **Effective context engineering for AI agents** (2025-09-29) — anthropic.com/engineering/effective-context-engineering-for-ai-agents. Context rot; just-in-time retrieval; subagents return condensed summaries (often 1–2K tokens); notes outside the context window.
- **Claude Code best practices** — code.claude.com/docs/en/best-practices. A subagent is the same or a smaller model on the same task: parallelism or fresh eyes, not a smarter answer; a fresh subagent must regather context. Haiku fits simple subagent jobs; Sonnet costs less on routine work; `max` tends to overthink. Every request re-sends the whole conversation. Ask for evidence (command and output); a reviewer asked to find problems will always find something.
- **Subagents** — code.claude.com/docs/en/sub-agents. Per-call `model` (alias) and `effort` on the Agent tool override the agent file (effort: Claude Code 2.1.292+); `CLAUDE_CODE_EFFORT_LEVEL` overrides both. A subagent on a model other than the session's does not get the session effort: set it. Main conversation for shared context and quick changes; subagents for verbose output and self-contained work.
- **Manage costs** — code.claude.com/docs/en/costs. Sonnet for most coding, Opus for complex architecture, `haiku` for simple subagent tasks; agent teams ≈ 7x tokens in plan mode, cost proportional to team size.
- **Model configuration** — code.claude.com/docs/en/model-config. Aliases (`opus`, `sonnet`, `haiku`, `fable`); current models default to `medium` effort in Claude Code; `high` for verification-heavy work.
- **Agent teams** — code.claude.com/docs/en/agent-teams. Significantly more tokens; for sequential work or same-file edits use one session or subagents; 3–5 teammates, "three focused teammates often outperform five scattered ones".
- **Skills** — code.claude.com/docs/en/skills. Body loads on invocation, supporting files only when read; after compaction the first 5,000 tokens of a skill are re-attached.
- **Effort** — platform.claude.com/docs/en/build-with-claude/effort. Effort is a behavioral signal, not a budget; `low` suits simple work such as subagents; Sonnet 5.5 `medium` for well-specified agentic coding, `high` for harder or longer work; Haiku 5.5 starts at `medium`, and at `low` long agent prompts may skip checks. Changing effort can invalidate the prompt cache.
- **Choosing a model** and **Optimizing for cost and intelligence** — platform.claude.com/docs/en/about-claude/models/. Tuning effort is often a better lever than switching models. An orchestrator with cheaper workers fits work that splits into independent parts or exceeds one context window; for one dependent chain, the orchestrator's model alone at lower effort came out ahead in every case measured on earlier models. Running at low effort and re-running failures at high saved cost at the same pass rate when tests gave a reliable failure signal (directional figures).
- **Choosing a Claude model and effort level in Claude Code** (blog, 2026-07-07) — claude.com/blog/claude-model-and-effort-level-in-claude-code. Default effort for most work; effort as a preference by type of work. "Did not know enough" → larger model; "did not try hard enough" → higher effort; smaller model for routine, precisely describable work.

## Research literature

- **MAST: Why Do Multi-Agent LLM Systems Fail?** (Cemri et al., 2025, arXiv 2503.13657). 14 failure modes in three groups: specification, inter-agent misalignment, task verification.
- **Towards a Science of Scaling Agent Systems** (Kim et al., arXiv 2512.08296; v1 with 180 configurations, v3 with 260). Gains on decomposable tasks, losses of 39–70% on sequential planning for every multi-agent variant; error amplification 17.2x for independent agents vs 4.4x with a central coordinator. Some figures differ slightly between v1 and v3 (best case +80.9% vs +80.8%, R² 0.513 vs 0.373).
- **AgentCoder** (arXiv 2312.13010), **MetaGPT** (arXiv 2308.00352), **CodeT** (arXiv 2207.10397), **Reflexion** (arXiv 2303.11366): execution feedback drives the gains.
- **Agentless** (arXiv 2407.01489): fixed pipeline, no agent loop, competitive at low cost.
- **LLMs Cannot Self-Correct Reasoning Yet** (Huang et al., arXiv 2310.01798); **self-preference bias** (Panickssery et al., arXiv 2404.13076); **sycophancy** (Sharma et al., arXiv 2310.13548): reviewers independent and told to verify, not agree.
- **Lost in the Middle** (Liu et al., arXiv 2307.03172): long contexts degrade recall.

## Local measurement (inference input)

End-to-end tests of the 1.1.0 workflow on a small sample project (proxy for 1.2.0): the orchestrator conversation was 69–100% of cost, almost all of it context carried and re-sent on each request rather than fresh file reads; each side session paid a start of ~75K tokens before any work; reviewers ran on the strongest model at high effort for changes of a few dozen lines.

## How the rules follow

| Rule | Basis |
|---|---|
| Cheapest route; R0 default for small work | Published: simplest first; not a smarter answer; single chain → one model. Inference: R0/R1 cost estimate from local measurement |
| Score before hand-over; explicit routing table | Published: agents judge effort poorly, explicit scaling rules. Inference: the rubric and thresholds |
| Model and effort per worker at dispatch | Published: per-call `model`/`effort`; Haiku for simple subagents; Sonnet medium/high by task difficulty |
| Side sessions only on R3 conditions | Published: teams cost more, sessions for long parallel work. Measured: ~75K start per session |
| ≤ 3 writers at once | Published: 3–5 parallel subagents; three focused teammates beat five |
| Risk counts in D; risk 2 adds review on any route | Inference |
| Escalation: effort first, then model | Published: effort often the better lever; did not try hard enough vs did not know enough. Inference: the one-step ladder |
| Change method after 2 failed rounds | Published: stopping conditions; literature: repeated self-correction degrades. Inference: the threshold |
| Checks on the pinned commit, exit code kept | Published: ask for evidence. Inference: mechanics |
| Fresh, different-model reviewer on the real diff | Literature: self-correction limits, self-preference, sycophancy. Limit: all roles are Claude models, so a different model reduces self-preference but not blind spots shared by one family; execution evidence comes first for that reason |
| Short returns, reports in files, references read when needed | Published: condensed returns, outputs in files, progressive disclosure |
| Centralized gate | Literature: 4.4x vs 17.2x error amplification |
| Clean tree, integrity check, merge candidate | Inference: a check run is evidence only for the exact files it ran on, and only if the change did not alter what the checks do; the default branch can move after review |
