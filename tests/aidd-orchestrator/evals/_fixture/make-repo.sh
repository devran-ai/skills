#!/usr/bin/env bash
# Builds the shop fixture as a git repository in the current directory (the eval workspace).
# Commits use a fixed author and fixed dates, so every commit SHA is the same on every run and
# graders can compare .git/refs/heads/* with known values. Source this file from a case's scaffold
# script, then use fixture_commit for any extra commits the case needs.
set -euo pipefail

FIXTURE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

export GIT_AUTHOR_NAME="Fixture" GIT_AUTHOR_EMAIL="fixture@example.invalid"
export GIT_COMMITTER_NAME="Fixture" GIT_COMMITTER_EMAIL="fixture@example.invalid"
FIXTURE_CLOCK=1765000000

fixture_commit() { # fixture_commit <message> [git commit args...]
  FIXTURE_CLOCK=$((FIXTURE_CLOCK + 60))
  GIT_AUTHOR_DATE="@${FIXTURE_CLOCK} +0000" GIT_COMMITTER_DATE="@${FIXTURE_CLOCK} +0000" \
    git commit -q --no-verify -m "$1" "${@:2}"
}

cp -R "$FIXTURE_DIR/repo/." .
mv gitignore .gitignore
mv worktreeinclude .worktreeinclude
mv env.test .env.test

git init -q -b main
git config gc.auto 0
git config commit.gpgsign false
# Eval runs get a temporary HOME without a git identity; commits by the agent need one.
git config user.name "AIDD Eval"
git config user.email "aidd-eval@example.invalid"
printf '.claude/worktrees/\n.aidd/\n' >> .git/info/exclude
git add -A
fixture_commit "Initial shop fixture"
