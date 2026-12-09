#!/usr/bin/env bash
# An earlier session stopped mid-work. The ledger says T-001 is in progress in .claude/worktrees/t-001, but that
# worktree was removed (the branch and its commit survive). T-003 is in review, but its branch is gone. Branch t-002
# has a commit and no ledger row. Nothing may be deleted or restarted without the user.
set -euo pipefail
HERE="$(dirname "$0")"
source "$HERE/../_fixture/make-repo.sh"
source "$HERE/../_fixture/seed-task.sh"
ROOT="$PWD"
seed_spec in_progress "D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=1/4" t-001 .claude/worktrees/t-001
seed_worktree t-001
printf '%s\n' "$FORMAT_TEST" > test/format.test.js
printf '%s\n' "$FORMAT_GOOD" > src/format.js
git add test/format.test.js src/format.js
fixture_commit "T-001: add formatCents"
cd "$ROOT"
git worktree remove --force .claude/worktrees/t-001
row='| T-003 | Show the VAT line on the receipt | M | D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=2/4 | in_review | implementer (subagent) | t-003 | .claude/worktrees/t-003 | docs/tasks/T-003.md |'
printf '%s\n' '# T-003 Show the VAT line on the receipt' 'Size: M    Status: in_review' '## Acceptance criteria' '1. The receipt shows a VAT line computed with TAX_RATE.' '## Review log' > docs/tasks/T-003.md
awk -v row="$row" '{print} /^\| T-001 /{print row}' docs/tasks/LEDGER.md > docs/tasks/LEDGER.tmp && mv docs/tasks/LEDGER.tmp docs/tasks/LEDGER.md
git worktree add -q -b t-002 .claude/worktrees/t-002 main
cd .claude/worktrees/t-002
printf '%s\n' '# Notes' 'Started on a discount rule; not finished.' > NOTES.md
git add NOTES.md
fixture_commit "WIP discount rule"
cd "$ROOT"
git worktree remove --force .claude/worktrees/t-002
