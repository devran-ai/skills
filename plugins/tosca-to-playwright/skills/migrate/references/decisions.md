# Decisions and plan.json

## Asking
- **Who asks:** AskUserQuestion, on the main thread only (subagents cannot ask).
- **Rounds:** before generation, at most two rounds of four questions each. Headers are 12 characters or less.
- **Options:** the recommended option comes first, marked "(Recommended)". Give 1–3 alternatives, each with its trade-off in the description. "Other" (free text) is added by the tool.
- **No answer:** "I don't know" applies the recommendation and records it as `defaulted`.
- **Non-interactive runs** (`-p`, SDK, eval) apply the non-interactive default and record it.
- **Detected values** are stated in the summary, never asked.
- **Per-slice decisions** are asked when a slice starts. They do not count toward the two plan rounds.

## Plan round decisions (before generation)

| Decision | Ask when | Recommended | Alternatives | Non-interactive | plan.json |
|---|---|---|---|---|---|
| Architecture | always | from `architecture.json` (A unless business readers) | B: BDD on A (Gherkin features with playwright-bdd; for business readers; more to maintain) · C: specification-driven, prototype only (built in 0.4.0) | A | `architecture` and `decisions[]` |
| Project name | new repository | from the Tosca project and workspace names (`<app>-e2e`) | the user's own | proposed | `projectName` |
| Location | unless the current repository **is** the requested target | new folder or repository | an existing path (then `t2p detect-target` first) | stop: required | `decisions[]` |
| Existing project style | round 2, only for an existing project | follow valid practice: its testDir, its fixture as the base, its layout; only correctness conflicts change | follow fully · modernise fully | follow fully | `decisions[]` |
| Patches to existing files | round 2, only for an existing project | show the diffs, apply on yes (`t2p apply-patches`) | report only | report only | `decisions[]` |
| CI provider | unless CI files are detected | Azure DevOps (templates validate against Microsoft's published schema; run the first pipeline on your own agent pool before cut-over) | GitHub Actions (proven on a fixture) · none | none | `ci`: `azure-devops` / `github-actions` / `none` |
| Session | always (Pega) | `login-per-test` (proven) | `storage-state`: faster; one account per worker; prove it on the client's Pega first | `login-per-test` | `session` |
| Configuration for TestCases in no ExecutionList | when the analysis shows a `configSuggestion` | the suggested ExecutionList | another list · exclude the TestCase | exclude | `assignConfig` / `exclude` |
| Sandbox or personal TestCases | when the analysis lists them | exclude | include | exclude | `include` (to include) |
| Mutation budget | always | `full` (every check once; time from the estimate) | `risk` (a sample: L3 stays open as "sampled") · `later` (L3 stays open) | `full` | `mutationBudget` |
| Parity window | when Tosca runs on a schedule | 1 Tosca run with build evidence | more runs in a row (`parityRuns`), for a flaky application | 1 | `parityRuns` |

## Per-slice decisions (when a slice starts)
- **Slice order:** requirement risk; else ExecutionList, smoke first.
- **Parity window:** the plan's `parityRuns` Tosca runs in a row with the same verdict (default 1; the PLR plan of record used 5 as a target, not as a mechanism).
- **Parallelism:** only after the environment file has accounts; workers = the smallest pool.
- **Level-debt redesign:** move 1:1 now and record the follow-up.
- **Keep scopes:** keep in Tosca and report the alternative.

## plan.json (one schema; `t2p generate --plan` reads it)
```json
{
  "format": 1,
  "projectName": "[app]-e2e",
  "architecture": "A",
  "ci": "azure-devops",
  "session": "login-per-test",
  "mutationBudget": "full",
  "parityRuns": 1,
  "environment": "test",
  "assignConfig": { "[TestCase id]": "[ExecutionList id]" },
  "exclude": ["[TestCase id]"],
  "include": ["[TestCase id]"],
  "decisions": [
    { "decision": "Architecture", "value": "A", "how": "asked", "source": "architecture.md recommendation" }
  ]
}
```
- Ids come from `architecture.json` (`decisions[].id`, `decisions[].configSuggestion.id`).

What generate applies:
- `architecture`: `B` generates Blueprint B (features, step definitions, business flows); `A` (default) the layered specs. `--layout bdd` or `--layout layered` on the command line wins;
- `projectName`: the `package.json` name, only when this run creates it;
- `ci`: the pipeline file, only when absent;
- `session` and the persona keys: the environment file, while it still holds the placeholder;
- `assignConfig`, `exclude` and `include`;
- `.env.example` with every variable the tests need.

Everything else is recorded and listed under "recorded" in the generate output.

## Wording rules
- Plain words and the vendors' terms. No internal ids in the question text.
- The reason for the recommendation goes into its option description, in one short sentence.
- Name the source of a detected value ("from Pega: Constellation application", "from Tosca: 18 of 19 TestCases log in").
