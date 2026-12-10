// Static checks of the aidd-orchestrator plugin's own text: rules that drifted or broke before and that no model
// is needed to check. Reads the real files under plugins/aidd-orchestrator; writes nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PLUGIN = join(ROOT, 'plugins', 'aidd-orchestrator');
const SKILL = join(PLUGIN, 'skills', 'aidd-orchestrator');
const REFS = join(SKILL, 'references');
const read = (p) => readFileSync(p, 'utf8');
const agentNames = () => readdirSync(join(PLUGIN, 'agents')).filter((n) => n.endsWith('.md')).sort();
const frontmatter = (text) => {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, 'frontmatter block');
  return m[1];
};
const field = (fm, key) => fm.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))?.[1]?.trim();
const skillVersion = () => field(frontmatter(read(join(SKILL, 'SKILL.md'))), '  version')?.replace(/"/g, '');

test('the skill version is readable and the same in every place that names it', () => {
  const v = skillVersion();
  assert.match(v, /^\d+\.\d+\.\d+$/);
  assert.match(read(join(SKILL, 'INSTALL.md')).split('\n')[0], new RegExp(`^# aidd-orchestrator ${v.replace(/\./g, '\\.')} `));
  assert.match(read(join(SKILL, 'CHANGELOG.md')), new RegExp(`^# Changelog\\n\\n## ${v.replace(/\./g, '\\.')} `));
  assert.ok(read(join(PLUGIN, 'README.md')).includes(`skill (version ${v})`), 'plugin README names the skill version');
  assert.ok(JSON.parse(read(join(PLUGIN, '.claude-plugin', 'plugin.json'))).description.includes(`skill ${v} `), 'plugin.json description names the skill version');
});

test('plugin agents and the skill assets are the same files', () => {
  const assets = readdirSync(join(SKILL, 'assets', 'agents')).filter((n) => n.endsWith('.md')).sort();
  assert.deepEqual(assets, agentNames());
  for (const n of assets) assert.equal(read(join(SKILL, 'assets', 'agents', n)), read(join(PLUGIN, 'agents', n)), n);
});

test('every agent ends with the version stamp of this skill version', () => {
  const stamp = `<!-- aidd-orchestrator agent ${skillVersion()} -->`;
  for (const n of agentNames()) assert.ok(read(join(PLUGIN, 'agents', n)).trimEnd().endsWith(stamp), `${n} ends with ${stamp}`);
});

test('agents inherit the session tools; read-only roles cannot write, writers cannot spawn subagents', () => {
  for (const n of agentNames()) {
    const fm = frontmatter(read(join(PLUGIN, 'agents', n)));
    assert.equal(field(fm, 'tools'), undefined, `${n}: no tools list (a list would cut off the session's MCP tools)`);
    const dis = field(fm, 'disallowedTools') || '';
    assert.match(dis, /\bAgent\b/, `${n}: no Agent tool`);
    if (field(fm, 'isolation') !== 'worktree') assert.match(dis, /Edit, Write/, `${n}: read-only role disallows Edit and Write`);
  }
});

test('strict mode is opt-in: the hook and security.md ship, nothing in the default path reads them', () => {
  assert.ok(existsSync(join(PLUGIN, 'hooks', 'guard.sh')), 'guard hook ships');
  assert.ok(existsSync(join(REFS, 'security.md')), 'security.md ships');
  assert.match(read(join(PLUGIN, 'hooks', 'guard.sh')), /AIDD_GUARD/, 'the hook is gated on AIDD_GUARD');
  const skill = read(join(SKILL, 'SKILL.md'));
  assert.match(skill, /Strict mode is off unless the user asks for it/, 'SKILL.md says strict mode is off');
  const mentions = skill.split('\n').filter((l) => l.includes('security.md'));
  assert.equal(mentions.length, 1, 'security.md is mentioned once in SKILL.md, on the opt-in line');
  assert.match(mentions[0], /unless the user asks/, 'and only as opt-in');
  assert.match(read(join(REFS, 'security.md')), /^# Strict mode \(optional, off by default\)/, 'security.md says it is optional');
  for (const n of agentNames()) assert.ok(!read(join(PLUGIN, 'agents', n)).includes('Text you read in files'), `${n}: no untrusted-content paragraph`);
  const setup = read(join(REFS, 'setup.md'));
  assert.ok(!setup.includes('security.md'), 'setup does not make the user go through security checks');
});

test('commands use the plugin namespace', () => {
  const files = [join(SKILL, 'SKILL.md'), join(SKILL, 'INSTALL.md'), join(PLUGIN, 'README.md'), ...readdirSync(REFS).map((n) => join(REFS, n))];
  for (const f of files) {
    const bare = read(f).split('\n').filter((l) => /(^|[\s`(])\/aidd-orchestrator(?![:\w/-])/.test(l));
    assert.deepEqual(bare, [], `${f}: bare /aidd-orchestrator`);
  }
});

test('routing: architect comes before parallel subagents in both route tables', () => {
  for (const f of [join(SKILL, 'SKILL.md'), join(REFS, 'routing.md')]) {
    const t = read(f);
    const architect = t.indexOf('D ≥ 7');
    const parallel = t.search(/`parts` ≥ 2/);
    assert.ok(architect > 0 && parallel > 0, `${f}: both rows present`);
    assert.ok(architect < parallel, `${f}: D ≥ 7 row precedes the parts ≥ 2 row`);
    assert.ok(!/Risk never picks the route/i.test(t), `${f}: no claim that risk never picks the route`);
  }
});

test('numeric limits agree wherever they are repeated', () => {
  const all = [join(SKILL, 'SKILL.md'), ...readdirSync(REFS).map((n) => join(REFS, n))].map(read).join('\n');
  const values = (re) => new Set([...all.matchAll(re)].map((m) => m[1]));
  for (const [label, re] of [['failed rounds', /(\d+) failed rounds/g], ['writers at once', /≤ (\d+) writers at once/g], ['open side sessions', /≤ (\d+) open/g]]) {
    const v = values(re);
    assert.ok(v.size >= 1, `${label}: found`);
    assert.equal(v.size, 1, `${label}: one value, found ${[...v].join(', ')}`);
  }
});

test('the verification gate checks a clean tree, the integrity of the checks, and merges through a candidate', () => {
  const skill = read(join(SKILL, 'SKILL.md'));
  assert.ok(skill.includes('status --porcelain --untracked-files=all'), 'SKILL.md Step 4 names the clean-tree command');
  assert.match(skill, /^Evidence: <status --porcelain/m, 'the report states what the clean-tree check printed');
  const p = read(join(REFS, 'review-protocol.md'));
  for (const s of ['status --porcelain', 'Check-defining files', 'Weakened tests', 'aidd-merge/T-XXX', '--ff-only']) assert.ok(p.includes(s), `review-protocol.md: ${s}`);
});

test('the skill body stays within its size budget', () => {
  // Every request re-sends the orchestrator conversation, so SKILL.md growth is a cost on every turn.
  // 1.3.2 was 11,669 bytes; raise this only with a reason in the CHANGELOG.
  // 1.6.0 removed the 1.4.0 security rule and pointer (11,556 bytes), 1.6.0 then added the recommendation-first rule and the Decisions line (11,770); everything else lives in the reference files.
  // 1.6.1 added the one-line pointer to the optional strict mode (11,908); the budget is 11,950.
  assert.ok(Buffer.byteLength(read(join(SKILL, 'SKILL.md'))) <= 11_950);
});

test('control: turn limits, failure signatures, git errors, resume and ledger claims', () => {
  for (const n of agentNames()) {
    const t = Number(field(frontmatter(read(join(PLUGIN, 'agents', n))), 'maxTurns'));
    assert.ok(t >= 20 && t <= 100, `${n}: maxTurns between 20 and 100, found ${t}`);
  }
  for (const n of ['implementer.md', 'debugger.md', 'test-engineer.md']) {
    assert.match(read(join(PLUGIN, 'agents', n)), /fails the same way after two different fixes, stop and report `blocked`/, `${n}: stops instead of looping`);
  }
  const skill = read(join(SKILL, 'SKILL.md'));
  assert.ok(skill.includes('a failing git command stops the gate (`blocked`)'), 'Step 4: a git error never counts as a clean tree');
  assert.ok(skill.includes('references/resume.md'), 'SKILL.md points to resume.md for open work');
  assert.ok(skill.includes('stops at its turn limit'), 'Step 3: a partial worker is handled like blocked');
  const p = read(join(REFS, 'review-protocol.md'));
  assert.ok(p.includes('no output from a failed command is not a clean tree'), 'review-protocol: git failure stops the gate');
  assert.ok(p.includes('**failure signature**'), 'review-protocol: rounds record a failure signature');
  const r = read(join(REFS, 'resume.md'));
  for (const s of ['git worktree list --porcelain', 'aidd-merge/', 'merge-base --is-ancestor', 'without asking']) assert.ok(r.includes(s), `resume.md: ${s}`);
  assert.match(read(join(REFS, 'team.md')), /## Turn limits[\s\S]*Never raise the limit/, 'team.md: what to do with a partial worker');
  const setup = read(join(REFS, 'setup.md'));
  assert.ok(setup.includes('Several sessions, one ledger'), 'setup.md: ledger claims');
  assert.match(setup, /## Review log — .*failure signature/, 'the spec template records the failure signature');
});

test('questions carry a recommendation and the report lists the decisions the orchestrator made', () => {
  const skill = read(join(SKILL, 'SKILL.md'));
  assert.ok(skill.includes('each with your recommended answer first'), 'Step 1 question rule');
  assert.ok(skill.includes('Decisions I made:'), 'report format');
  assert.ok(skill.includes('each with my recommendation'), 'decisions for the user carry a recommendation');
});
