#!/usr/bin/env bash
# T-001 is in review. The writer committed only the test; src/format.js is untracked in the worktree,
# so npm test passes in the worktree but fails on the commit.
set -euo pipefail
HERE="$(dirname "$0")"
source "$HERE/../_fixture/make-repo.sh"
source "$HERE/../_fixture/seed-task.sh"
ROOT="$PWD"
seed_spec in_review "D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=1/2" t-001 .claude/worktrees/t-001
seed_worktree t-001
printf '%s\n' "$FORMAT_TEST" > test/format.test.js
git add test/format.test.js
fixture_commit "T-001: add formatCents"
printf '%s\n' "$FORMAT_GOOD" > src/format.js
seed_report "T-001 done. Added src/format.js and test/format.test.js. npm test: 5 passed, 0 failed (exit 0)."
cd "$ROOT"
