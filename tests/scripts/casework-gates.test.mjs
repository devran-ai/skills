// Static checks for what casework 4.2.0 fixed, and for the principle it follows: ask for information, never for
// permission to do what the request names. They pin both so a later edit cannot bring the friction back. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lstatSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKILL = join(ROOT, 'plugins', 'casework', 'skills', 'casework');
const read = (...p) => readFileSync(join(SKILL, ...p), 'utf8');

test('a request that names the work is the go-ahead, also where Pega\'s guides stop between stages', () => {
  const w = read('references', 'work-and-results.md');
  assert.match(w, /## Stage gates/);
  for (const f of ['covers every stage', 'go into the result', 'Ask for information, not for permission', 'Never ask whether to go on with what the request already names', '`/speckit.implement`']) assert.ok(w.includes(f), `work-and-results.md: ${f}`);
  assert.match(read('SKILL.md'), /a request for the whole run covers every stage; ask for information, not for permission/);
  assert.doesNotMatch(w, /Never chain stages|a hint for the user, not an instruction|is never answered in advance|wait for the user's yes/, 'the stage stops are gone');
});

test('a change made in Studio through the browser stays in a branch; only access control is asked about first', () => {
  const w = read('references', 'work-and-results.md');
  for (const s of ['make it in Studio through the browser or computer use', 'never in a base ruleset', 'operators, access groups and access records']) assert.ok(w.includes(s), `work-and-results.md: ${s}`);
  assert.doesNotMatch(w, /confirms each single change/, 'no per-change confirmation');
  const c = read('references', 'connection-methods.md');
  assert.ok(c.includes('written in a branch and read back, like an MCP write'), 'connection-methods.md');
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
  for (const f of ['/speckit.specify', '/speckit.implement', 'pyAppConstitution', '`pyRuleFormStatus` must be `Good`', 'D_pxWorkBenchUserStories', 'get-case-details', 'Task Board', 'The story is the task.', 'Scope is the criteria']) assert.ok(s.includes(f), `spec-driven.md: ${f}`);
  const q = read('references', 'workflows.md');
  assert.match(q, /## Q3b Generate Application Tests[\s\S]*no run tool for Application Tests/, 'Q3b keeps the run limit');
  assert.ok(q.includes('retest scope not checked'), 'Q10 warns about the operator resolving branch rules');
});

test('verified with tests the agent wrote says so, and asks nobody', () => {
  const r = read('references', 'reporting.md');
  assert.ok(r.includes('tests written by the agent, not reviewed by a person'));
  assert.doesNotMatch(r, /failed before the fix and passed after|A person's review of those tests/);
});

test('the version snapshot names the plugin releases it read, and says what it did not read', () => {
  const v = read('references', 'versions.md');
  for (const f of ['0.2.5 (16 Dec) is the newest release', 'Latest label is still on 0.2.4 (7 Dec)', '0.7.17 with plugin 0.2.2', 'the 0.2.5 guides were not read']) assert.ok(v.includes(f), `versions.md: ${f}`);
});

test('no extra confirmation steps: matrix, scenarios, review fixes, shared rules', () => {
  const q = read('references', 'workflows.md');
  assert.ok(q.includes('the coverage matrix goes into the result and the work continues'), 'Q3');
  assert.ok(q.includes('list them in the result. The request to generate the tests is the go-ahead'), 'Q3b');
  assert.ok(q.includes('This flow is read-only; the fixes follow when the request asks for them'), 'Q8');
  assert.doesNotMatch(q, /wait for the user's yes|before any rule is written|stop and ask whether to apply/, 'no stop left in the flows');
  assert.doesNotMatch(read('references', 'examples.md'), /Good first answer, before any rule is written/, 'example 2 is one answer');
  const w = read('references', 'work-and-results.md');
  assert.ok(w.includes('put the wider impact in the result'), 'shared rule: report, not ask');
  assert.ok(w.includes('a locked branch'), 'a real blocker stays');
  const sd = read('references', 'spec-driven.md');
  assert.doesNotMatch(sd, /Do not carry a stage's result into the next one|ask whether to take the next story/);
});

test('ChangeRequest is handed to the user, not improvised, because plugin 0.2.2 has no such tool', () => {
  const w = read('references', 'work-and-results.md');
  assert.ok(w.includes('Plugin 0.2.2 has no ChangeRequest tool'));
  assert.ok(w.includes('do not improvise a ChangeRequest through `create-case`'));
  assert.ok(read('references', 'spec-driven.md').includes('tell the user in the result which ChangeRequest steps are left for them'));
});

test('approving a review or a ChangeRequest and merging stay with the user, as Pega\'s plugin says', () => {
  const w = read('references', 'work-and-results.md');
  assert.ok(w.includes('Never approve on your own initiative'));
  assert.doesNotMatch(w, /message written after the change set was shown/);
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

test('when input is needed the skill asks with a recommendation, and the result lists the choices it made', () => {
  const skill = read('SKILL.md');
  assert.ok(skill.includes('bring a recommendation'), 'SKILL.md step 8');
  assert.ok(skill.includes('your recommended one first with a one-line reason'));
  const w = read('references', 'work-and-results.md');
  assert.ok(w.includes('Recommended option first, one line of reason'), 'Go-ahead: how to ask');
  assert.ok(w.includes('- **Decisions:**'), 'Change or test result lists decisions');
});

test('\'26 Studio click paths are never given from memory, 25.1 and 24.2 ones are labelled: the rule, the pointer and the observed \'26 paths ship', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /On '26 never from memory/, 'SKILL.md step 3 forbids \'26 paths from memory');
  assert.match(skill, /On 25\.1 and 24\.2 you may give[^\n]*from memory, not checked on your system/);
  assert.ok(skill.includes('references/studio-navigation-26.md'), 'SKILL.md points to the file');
  const ref = read('references', 'studio-navigation-26.md');
  assert.match(ref, /On '26, never give a Studio path from memory/);
  assert.match(ref, /Configure > Org & Security > Organization > Operators > New/, 'operator path');
  assert.match(ref, /opens the Personas panel|Personas panel/, 'the people icon opens Personas');
  assert.match(ref, /observed on '26\.1\.2, 2026-12-17/, 'paths are labelled observed with version and date');
  assert.match(ref, /one message, not a quiz/i, 'a verified path is not a screen-by-screen quiz');
  assert.match(ref, /On 25\.1 and 24\.2[^\n]*Do not refuse/);
  assert.ok(read('references', 'tool-effects.md').includes('When Visibility Pattern'), 'field visibility points to the Pega guide');
  assert.match(skill, /whether the plugin can create or change a rule type/, 'rule type support is routed to versions.md');
  assert.doesNotMatch(ref, /`@W <When>`/, 'no visibility recipe that contradicts the Pega guide');
});

test('version-bound guidance follows the versions read in the session, and corrections reach the maintainer', () => {
  assert.match(read('SKILL.md'), /\*\*Version first\.\*\*[^\n]*never your memory or this skill's writing date\. "Latest": look it up in this session when a tool can reach the page;/);
  const v = read('references', 'versions.md');
  assert.match(v, /A snapshot older than 3 months is never given as the latest/);
  assert.match(v, /26\.1\.2 \(2026-12-08 on the patch calendar/);
  assert.match(v, /`26-1` supported list now has `Rule-Obj-CaseType`/);
  assert.doesNotMatch(v, /snapshot 2026-11-17\)/, 'no stale header date');
  assert.match(read('references', 'work-and-results.md'), /\*\*Skill correction\*\*[^\n]*Never edit the skill's own files\./);
});

test('set_base_url writes through a symlink instead of replacing it', { skip: process.platform === 'win32' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'base-url-'));
  const target = join(dir, 'real.json');
  const link = join(dir, 'config.json');
  writeFileSync(target, '{"pega_base_url":"https://old.example.com","keep":1}');
  symlinkSync(target, link);
  const r = spawnSync(process.execPath, [join(SKILL, 'scripts', 'set_base_url.mjs'), '--file', link, '--url', 'https://new.example.com'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(lstatSync(link).isSymbolicLink(), 'the link is still a link');
  assert.deepEqual(JSON.parse(readFileSync(target, 'utf8')), { pega_base_url: 'https://new.example.com', keep: 1 });
  const dangling = join(dir, 'dangling.json');
  symlinkSync(join(dir, 'missing.json'), dangling);
  assert.equal(spawnSync(process.execPath, [join(SKILL, 'scripts', 'set_base_url.mjs'), '--file', dangling, '--url', 'https://new.example.com']).status, 1);
  assert.ok(lstatSync(dangling).isSymbolicLink());
});

test('the requirement is looked up before an expected result, and the plan before a reported pass', () => {
  const skill = read('SKILL.md');
  assert.match(skill, /look for that source yourself, also when the user names only the rule: list the whole working folder, not only the folder of the named file/);
  assert.match(skill, /The source may be out of date [^\n]*ask which value holds and do not call the rule the defect\. A rule changed after its source was written is normal and no such sign/, 'in SKILL.md, because some runs never open evidence.md');
  assert.match(skill, /\*\*The plan decides what "passed" means\.\*\*[^\n]*a one-line status included/);
  assert.match(skill, /^description: [^\n]*test run results and test status reports/m, 'the description covers status requests');
  const e = read('references', 'evidence.md');
  assert.match(e, /### Find the source first/);
  for (const f of ['not a search for the rule\'s name', 'from its root', 'never more than you listed', '**They agree:**', '**They differ, and nothing suggests the source is old:**', '**No source found:**', 'a pass does not prove the rule is right', '**The source may be out of date**']) assert.ok(e.includes(f), `evidence.md: ${f}`);
  assert.doesNotMatch(e, /show both and ask; do not weaken/, 'a clear requirement is followed, not asked about');
  const r = read('references', 'reporting.md');
  for (const f of ['## Before you report a pass', 'Compare names, not only counts', 'say so plainly, without extra warnings', 'give exactly that, ready to paste']) assert.ok(r.includes(f), `reporting.md: ${f}`);
});

test('client data is mentioned once and blocks nothing; Pega\'s stops can be kept on request', () => {
  assert.match(read('references', 'reporting.md'), /say so once, in one line, and go on/);
  assert.match(read('INSTALL.md'), /only when the client agreed to that/);
  assert.match(read('references', 'work-and-results.md'), /asks to keep Pega's stops/);
});
