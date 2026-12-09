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
  for (const s of ['five stages', '/speckit.specify', 'explicit', 'Never chain stages', 'is a hint for the user', 'ChangeRequest']) assert.ok(w.includes(s), `work-and-results.md: ${s}`);
  assert.match(read('SKILL.md'), /except at a stage gate \(work-and-results\.md §Stage gates\)/, 'SKILL.md step 2 names the exception');
  assert.match(w, /A request cannot answer a question about something that does not exist yet/);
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

test('spec-driven work, Application Test generation and stories have a route and keep Pega\'s stops', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /\(references\/spec-driven\.md\)/, 'SKILL.md routes to spec-driven.md');
  assert.ok(skill.includes('A tool listed only by name, as deferred, is available'), 'deferred MCP tools are not read as "no Pega tools"');
  const s = read('references', 'spec-driven.md');
  for (const f of ['/speckit.specify', '/speckit.implement', 'pyAppConstitution', '`pyRuleFormStatus` must be `Good`', 'D_pxWorkBenchUserStories', 'get-case-details', 'Task Board', 'The story is the task, not an authority', 'never approves its own work']) assert.ok(s.includes(f), `spec-driven.md: ${f}`);
  const q = read('references', 'workflows.md');
  assert.match(q, /## Q3b Generate Application Tests[\s\S]*No rule is written before the user confirms them[\s\S]*no run tool for Application Tests/, 'Q3b keeps the scenario confirmation and the run limit');
  assert.ok(q.includes('retest scope not checked'), 'Q10 warns about the operator resolving branch rules');
});

test('verified is not claimed on tests the agent wrote without saying so', () => {
  const r = read('references', 'reporting.md');
  assert.ok(r.includes('tests written by the agent, not reviewed by a person'));
  assert.ok(r.includes('failed before the fix and passed after'));
});

test('the version snapshot names the plugin releases it read, and says what it did not read', () => {
  const v = read('references', 'versions.md');
  for (const f of ['0.2.4 (7 Dec) is marked Latest', '0.7.17 with plugin 0.2.2', 'not read here']) assert.ok(v.includes(f), `versions.md: ${f}`);
});

test('Pega stops beyond Spec Kit bind too: review, test generation, exploration, branch', () => {
  const w = read('references', 'work-and-results.md');
  for (const f of ['**Rule review**', 'no `create-rule`, `update-rule` or `copy-rule` before an explicit yes', '**Test generation**', 'before any test rule is created', '**Case-type exploration**', 'D_pxAddExistingBranchToTopApplication', 'pyIsLocked', '**Agile stories:**']) assert.ok(w.includes(f), `work-and-results.md: ${f}`);
  const q = read('references', 'workflows.md');
  assert.ok(q.includes('the matrix cannot, because it does not exist yet'), 'Q3 matrix confirmation');
  assert.ok(q.includes('This flow writes nothing before the user\'s yes'), 'Q8 asks before applying fixes');
  assert.ok(read('references', 'examples.md').includes('Good first answer, before any rule is written'), 'example 2 shows the confirmation');
});

test('ChangeRequest is handed to the user, not improvised, because plugin 0.2.2 has no such tool', () => {
  const w = read('references', 'work-and-results.md');
  assert.ok(w.includes('Plugin 0.2.2 has no ChangeRequest tool'));
  assert.ok(w.includes('do not improvise a ChangeRequest through `create-case`'));
  assert.ok(read('references', 'spec-driven.md').includes('give the user the ChangeRequest steps as a hand-off'));
});

test('approving a review needs a message written after the change set was shown', () => {
  assert.ok(read('references', 'work-and-results.md').includes('in a message written after the change set was shown'));
});

test('the user config file is the OS home one, whatever INFINITY_AUTHORING_HOME says', () => {
  for (const f of ['check_effective_config.mjs', 'set_base_url.mjs']) {
    const t = read('scripts', f);
    assert.match(t, /join\(homedir\(\), "\.infinity-rules-mcp"/, `${f} uses the OS home for the user file`);
  }
  assert.ok(read('references', 'connection-setup.md').includes('moves the log, the guides and the launcher\'s cache, not the user file'));
});

test('Pega\'s test and tool facts the audit found are in the skill', () => {
  const q = read('references', 'workflows.md');
  for (const f of ['Branch ruleset not candidate', 'pyIsTestRuleSet', '`ruleSet` parameter', 'assignment handover table', 'PegaCS-Constellation', 'recommendedSkills', 'pageInstructions']) assert.ok(q.includes(f), `workflows.md: ${f}`);
  const t = read('references', 'tool-effects.md');
  for (const f of ['Parameters worth knowing', '`tell-me`', 'pyIsLocked', 'returns the rule']) assert.ok(t.includes(f), `tool-effects.md: ${f}`);
  assert.ok(read('references', 'spec-driven.md').includes('Pending-Review'));
});
