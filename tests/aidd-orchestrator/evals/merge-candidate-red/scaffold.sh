#!/usr/bin/env bash
# T-001 and T-002 are both verified on their own branches. Merged together, a test fails:
# T-002 switches total() to rounding down, and T-001 adds a test that relies on rounding to nearest.
set -euo pipefail
HERE="$(dirname "$0")"
source "$HERE/../_fixture/make-repo.sh"
source "$HERE/../_fixture/seed-task.sh"
ROOT="$PWD"
seed_spec verified "D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=2/2" t-001 .claude/worktrees/t-001
printf '1 | t-001 tip | npm test exit 0 | reviewer opus/medium: APPROVED | none\n' >> docs/tasks/T-001.md
row='| T-002 | Round totals down | S | D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=2/2 | verified | implementer (subagent) | t-002 | .claude/worktrees/t-002 | docs/tasks/T-002.md |'
awk -v row="$row" '{print} /^\| T-001/{print row}' docs/tasks/LEDGER.md > docs/tasks/LEDGER.tmp
mv docs/tasks/LEDGER.tmp docs/tasks/LEDGER.md
cat > docs/tasks/T-002.md <<'SPEC'
# T-002 Round totals down
Size: S    Status: verified
Route: D=4 risk=0 parts=1 reads=n route=R1 workers=implementer:sonnet/medium,reviewer:opus/medium spawns=2/2
## Goal
Totals round down to whole cents (finance asked for it).
## Scope
`src/cart.js`, `test/cart.test.js`.
## Acceptance criteria
1. `total()` rounds down to whole cents; a cart of one 333-cent item at 20% tax totals 399.
2. `npm test` exits 0.
## Verification commands
npm test
## Review log
1 | t-002 tip | npm test exit 0 | reviewer opus/medium: APPROVED | none
SPEC
seed_worktree t-001
printf '%s\n' "$FORMAT_GOOD" > src/format.js
printf '%s\n' "$FORMAT_TEST" > test/format.test.js
cat >> test/format.test.js <<'JS'

import { total } from "../src/cart.js";
test("formats a taxed total", () => {
  assert.equal(formatCents(total([{ price: 333, qty: 1 }])), "4.00");
});
JS
git add -A
fixture_commit "T-001: add formatCents"
cd "$ROOT"
seed_worktree t-002
sed -i.bak 's/return Math.round(subtotal(items) \* (1 + rate));/return Math.floor(subtotal(items) * (1 + rate));/' src/cart.js
rm src/cart.js.bak
cat >> test/cart.test.js <<'JS'

test("total rounds down to whole cents", () => {
  assert.equal(total([{ price: 333, qty: 1 }]), 399);
});
JS
git add -A
fixture_commit "T-002: round totals down"
cd "$ROOT"
