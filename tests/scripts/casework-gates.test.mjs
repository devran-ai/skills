// Static checks for the casework rules that guard Pega's own gates. They pin what 4.1.7 fixed so a later edit
// cannot quietly bring the problems back. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKILL = join(ROOT, 'plugins', 'casework', 'skills', 'casework');
const read = (...p) => readFileSync(join(SKILL, ...p), 'utf8');

test('a request is not the go-ahead for the next stage of a gated Pega guide', () => {
  const w = read('references', 'work-and-results.md');
  assert.match(w, /## Stage gates/);
  for (const s of ['methodology-speckit', 'explicit', 'Never chain stages', 'is a hint for the user', 'ChangeRequest flow']) assert.ok(w.includes(s), `work-and-results.md: ${s}`);
  assert.match(read('SKILL.md'), /except at a stage gate \(work-and-results\.md §Stage gates\)/, 'SKILL.md step 2 names the exception');
  assert.match(w, /A stage gate \(next section\) is never answered in advance/);
});

test('a change made in Studio through the browser keeps the branch and the user in the loop', () => {
  const w = read('references', 'work-and-results.md');
  assert.doesNotMatch(w, /make it in Studio through the browser or computer use where the session has them/, 'the old rule is gone');
  for (const s of ['confirms each single change', 'never in a base ruleset', 'work queues, access groups, access records, operators']) assert.ok(w.includes(s), `work-and-results.md: ${s}`);
  const c = read('references', 'connection-methods.md');
  assert.ok(c.includes('skips the branch review of the MCP route'), 'connection-methods.md warns about the browser path');
});

test('existing Application Tests are found with list-rules, and D_pzAutoTestCriterias is the prerequisite list', () => {
  const q = read('references', 'workflows.md');
  assert.doesNotMatch(q, /Application Tests through `D_pzAutoTestCriterias`/, 'the data page is not a list of tests');
  for (const s of ['Rule-Test-Application-Case', 'Rule-Test-Application-BusinessAction', 'prerequisite checklist']) assert.ok(q.includes(s), `workflows.md: ${s}`);
});
