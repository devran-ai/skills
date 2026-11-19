# Case design

## Microjourney
One customer or employee goal, its trigger, its end state and the personas involved. Name the outcome and KPI it serves (express-practices.md).

## Case lifecycle
- Stages for the main path, alternate stages for exceptions; steps per stage with the persona who does them.
- Decisions, approvals, service levels and notifications per step.
- Child cases only where a part has its own lifecycle or owner.
- When connected, compare with existing case types (`list-casetypes`, Pega's `methodology-explore-case-type`) before proposing new ones.

## Data and integrations
Data objects with their fields and source (system of record, user, derived); the integrations each step needs and what happens when they fail. Pega's `methodology-case-data-modeling` and `methodology-integration` guides apply when connected.

## Stories and acceptance criteria
```
Story: As a <persona> I want <capability> so that <outcome>.
Acceptance criteria:
- Given <state>, when <action>, then <expected result>. Source: <rule, policy, stakeholder>.
Out of scope: <what this story does not cover>
```
Each criterion has one checkable expected result, including boundaries and negative paths (for example age 17 and 18, amount at the limit and one cent above). Roles and authorisation get their own criteria.

## Non-functional needs
Volume and response times, security and privacy (personal data, roles), accessibility, audit and retention, and the environments involved. Name what each needs to be tested on.

## Design review checklist
Outcome and KPI named · Microjourney small enough for one release · stages and personas complete · exception paths designed · data sources named · integration failures handled · criteria testable · reuse checked · non-functional needs stated · open questions have an owner.
