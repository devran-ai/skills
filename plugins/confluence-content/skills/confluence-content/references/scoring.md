# Score, publication checks and verdict

## Score model
Weights:
- Content accuracy and source traceability: 25%
- Task focus and completeness: 20%
- Information architecture and findability: 15%
- Language and terminology (Dutch by default): 15%
- Layout and readability: 10%
- Accessibility and platform behaviour: 10%
- Governance and maintenance: 5%

Category → round mapping (a category counts as assessed when all its rounds have been carried out):
- Content accuracy and source traceability (25%): round 2
- Task focus and completeness (20%): rounds 1 and 3
- Information architecture and findability (15%): rounds 1 and 6
- Language and terminology (Dutch by default) (15%): round 3
- Layout and readability (10%): round 4
- Accessibility and platform behaviour (10%): round 5
- Governance and maintenance (5%): round 6
At depth "Quick" (rounds 1 to 3), verification coverage is therefore 60%; use "Quick" only for a re-review or a first verdict on a short page with low impact.

Score each assessed category from 0 to 5: 0 fundamentally unusable, 1 major shortcomings, 2 several material shortcomings, 3 usable with noticeable points for improvement, 4 strong with limited points for improvement, 5 convincingly meets the criteria.

```
quality score         = 100 × sum(weight × score / 5) / sum(assessed weights)
verification coverage = sum(assessed weights) / sum(applicable weights)
```

Non-applicable categories count in neither denominator; give a short reason for each. Round to one decimal place.

Worked example: scores 4, 3, 4, 5, 4, not assessed, 3. Numerator: 20 + 12 + 12 + 15 + 8 + 3 = 70. Assessed weights: 90. Quality score 77.8; verification coverage 90%. With no open P0/P1 and 77.8 (≥ 75, < 90): rule 5, PUBLICATION-READY AFTER MINOR CORRECTIONS.

A score is an editorial aid, not objective proof of perfection.

## Publication-critical checks
1. No open P0 or P1 findings.
2. Key claims checked against a source or explicitly marked for validation by the content expert.
3. No sensitive data.
4. No `[OPEN-xx]` placeholders and no draft panel.
5. Owner and status present where the brief or policy requires them.
6. Rendering, links, macros and access permissions checked in the target environment.

## Publication verdict
Determine the verdict in this order; the first rule that applies decides:

1. Essential sources or context are missing so that key claims cannot be assessed, a P0 or P1 labelled "to be validated" is open, or verification coverage is below 60%: **INSUFFICIENTLY VERIFIABLE**.
2. There is an established open P0 or P1: **REVISION REQUIRED**.
3. The quality score is below 75, or the remaining corrections call for structural rewriting: **REVISION REQUIRED**.
4. The score is at least 90 and all six publication-critical checks have been carried out and passed: **PUBLICATION-READY**.
5. In all other cases: **PUBLICATION-READY AFTER MINOR CORRECTIONS**. This also applies when the content is otherwise in order but check 6 can only be carried out in the target environment. Name exactly which corrections or checks remain open. This verdict is not a final release.

The thresholds 60 and 75 are editorial agreements that the organisation can adjust. A high average score never lifts a publication blocker. A text review is no proof that the rendered page is technically correct.
