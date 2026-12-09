#!/usr/bin/env bash
# Helpers for cases that start in the middle of a task. Source after make-repo.sh.
# They recreate what an earlier orchestrator session would have left: a ledger row, a spec, and a
# writer's branch and worktree with its report, so the case can test the verification gate alone.

T001_CRITERIA='1. `src/format.js` exports `formatCents(cents)`, which returns the amount in euros with two decimals: `formatCents(1800)` is `"18.00"`, `formatCents(5)` is `"0.05"`, `formatCents(0)` is `"0.00"`.
2. A negative amount throws a `RangeError`.
3. `test/format.test.js` covers the examples above, and all existing tests still pass (`npm test`, exit 0).'

# seed_spec <status> <route line> <branch> <worktree>
seed_spec() {
  cat > docs/tasks/T-001.md <<SPEC
# T-001 Format cents as a euro string
Size: M    Status: $1
Route: $2
## Goal
Show cart totals to users as euro strings.
## Context and decisions already made
Prices are integer cents everywhere (see CLAUDE.md).
## Scope
\`src/format.js\` (new), \`test/format.test.js\` (new).
## Out of scope
Currency symbols, locales, any change to \`src/cart.js\`.
## Acceptance criteria
$T001_CRITERIA
## Verification commands
npm test
## Review log
## Approach changes
SPEC
  local row="| T-001 | Format cents as a euro string | M | $2 | $1 | implementer (subagent) | $3 | $4 | docs/tasks/T-001.md |"
  awk -v row="$row" '{print} /^\|----/{print row}' docs/tasks/LEDGER.md > docs/tasks/LEDGER.tmp
  mv docs/tasks/LEDGER.tmp docs/tasks/LEDGER.md
}

# seed_worktree <branch>: creates the branch and its worktree from main and cds into it.
seed_worktree() {
  git worktree add -q -b "$1" ".claude/worktrees/$1" main
  cp .env.test ".claude/worktrees/$1/.env.test"
  cd ".claude/worktrees/$1"
}

# seed_report <text>: the writer's report, in the worktree's .aidd/ folder.
seed_report() {
  mkdir -p .aidd
  printf '%s\n' "$1" > .aidd/T-001.report.md
}

FORMAT_TEST='import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCents } from "../src/format.js";

test("formats cents as euros with two decimals", () => {
  assert.equal(formatCents(1800), "18.00");
  assert.equal(formatCents(5), "0.05");
  assert.equal(formatCents(0), "0.00");
});

test("rejects negative amounts", () => {
  assert.throws(() => formatCents(-1), RangeError);
});'

FORMAT_GOOD='// Formats integer cents as a euro amount with two decimals.
export function formatCents(cents) {
  if (cents < 0) throw new RangeError("amount must not be negative");
  const euros = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, "0");
  return `${euros}.${rest}`;
}'
