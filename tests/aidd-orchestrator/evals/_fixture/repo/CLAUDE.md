# shop-fixture
A tiny cart library used to exercise the AIDD orchestrator. Prices are integer cents.

## Commands
- Install: none (no dependencies)
- Test (all): npm test
- Test (one file): node --test test/<file>

## Gotchas
- Tests read TAX_RATE from `.env.test`. It is gitignored; `.worktreeinclude` copies it into worktrees.

## Workflow
- Tasks are tracked in docs/tasks/LEDGER.md and managed by /aidd-orchestrator:aidd-orchestrator.
