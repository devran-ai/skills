# Offline diagnosis

For a pasted log, error text or export. Do not start a setup for it. If Tosca tools are in this session and one live read settles the question, do it in the same turn. Answer in this order:
1. **Observation:** what the text shows, quoted briefly (step, message, result).
2. **Hypotheses** with confidence (confirmed, strong, plausible, speculative). A cause is named only when the text supports it; extension, timing, browser policy or company policy are hypotheses until evidence supports them.
3. **Not verified:** what the text cannot show (the steps before, the TestCase structure, the target browser, the run context, versions).
4. **First check:** the one check that best tells the hypotheses apart.

Example, `No matching tab was found with the following properties: Title=*`: `Title=*` matches any title, so a likely reading is that Tosca saw no controllable tab at all (hypothesis). First check the result of the step just before (did the browser open, `OpenUrl` passed?), then the target browser of the run, then the run context (local, DEX agent, locked or minimised session). Only then the browser extension or timing. Reference: [HTML Modules](https://docs.tricentis.com/tosca-2026.1/en-us/content/standard_subset/engines_3.0/html.htm) (official; OpenUrl, CloseBrowser and the Browser TCP).
