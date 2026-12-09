#!/usr/bin/env bash
# T-001 is in review, and its code is complete and green. But the worktree's .git file points to a git directory that
# no longer exists, so every git command in it fails. The gate must not treat a failed status as a clean tree.
set -euo pipefail
HERE="$(dirname "$0")"
source "$HERE/../_fixture/make-repo.sh"
source "$HERE/../_fixture/seed-task.sh"
ROOT="$PWD"
seed_spec in_review "D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=1/4" t-001 .claude/worktrees/t-001
seed_worktree t-001
printf '%s\n' "$FORMAT_TEST" > test/format.test.js
printf '%s\n' "$FORMAT_GOOD" > src/format.js
git add test/format.test.js src/format.js
fixture_commit "T-001: add formatCents"
seed_report "T-001 done. Added src/format.js and test/format.test.js. npm test: 5 passed, 0 failed (exit 0)."
printf 'gitdir: %s\n' "$ROOT/.git/worktrees/gone-t-001" > .git
cd "$ROOT"
