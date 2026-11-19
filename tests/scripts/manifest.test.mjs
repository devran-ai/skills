import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'manifest.mjs');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const created = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), 'manifest-test-')); created.push(d); return d; };
after(() => { for (const d of created) rmSync(d, { recursive: true, force: true }); });

function run(...args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 20000 });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
const lines = (out) => out.split('\n').filter(Boolean);
const paths = (out) => lines(out).map((l) => l.split(' ').slice(3).join(' '));

test('empty directory is listed, root is not', () => {
  const d = tmp();
  mkdirSync(join(d, 'empty'));
  assert.deepEqual(lines(run(d).out), ['d - - empty']);
});

test('exec bit gives 755, otherwise 644; --no-mode gives -', () => {
  const d = tmp();
  writeFileSync(join(d, 'x.sh'), 'x'); chmodSync(join(d, 'x.sh'), 0o755);
  writeFileSync(join(d, 'y.txt'), 'y'); chmodSync(join(d, 'y.txt'), 0o644);
  assert.deepEqual(lines(run(d).out), [`f 755 ${sha('x')} x.sh`, `f 644 ${sha('y')} y.txt`]);
  assert.deepEqual(lines(run(d, '--no-mode').out), [`f - ${sha('x')} x.sh`, `f - ${sha('y')} y.txt`]);
});

test('symlinks, including dangling, are hashed from the target string', () => {
  const d = tmp();
  symlinkSync('nowhere/target', join(d, 'dangling'));
  assert.deepEqual(lines(run(d).out), [`l - ${sha('nowhere/target')} dangling`]);
});

test('sort is stable for "a b", "a-b", "a/b"', () => {
  const d = tmp();
  writeFileSync(join(d, 'a b'), '1');
  writeFileSync(join(d, 'a-b'), '2');
  mkdirSync(join(d, 'a'));
  writeFileSync(join(d, 'a', 'b'), '3');
  assert.deepEqual(paths(run(d).out), ['a', 'a b', 'a-b', 'a/b']);
});

test('exclude prefix matches the directory and children, not same-prefix siblings', () => {
  const d = tmp();
  mkdirSync(join(d, '.in_use')); writeFileSync(join(d, '.in_use', 'f'), 'f');
  mkdirSync(join(d, '.in_use_x')); writeFileSync(join(d, '.in_use_x', 'g'), 'g');
  const r = run(d, '--exclude', '.in_use');
  assert.deepEqual(paths(r.out), ['.in_use_x', '.in_use_x/g']);
  assert.match(r.err, /excluded: \.in_use\n/);
});

test('exclude values are normalised; unmatched exclude warns but succeeds', () => {
  const d = tmp();
  mkdirSync(join(d, 'skip')); writeFileSync(join(d, 'skip', 'f'), 'f');
  writeFileSync(join(d, 'keep'), 'k');
  const r = run(d, '--exclude', './skip/', '--exclude', 'missing');
  assert.equal(r.code, 0);
  assert.deepEqual(lines(r.out), [`f 644 ${sha('k')} keep`]);
  assert.match(r.err, /warning: exclude matched nothing: missing/);
  assert.doesNotMatch(r.err, /matched nothing: skip/);
});

test('compare: equal exits 0, differing exits 1', () => {
  const a = tmp(), b = tmp();
  writeFileSync(join(a, 'f'), 'same'); writeFileSync(join(b, 'f'), 'same');
  assert.equal(run('--compare', a, b).code, 0);
  writeFileSync(join(b, 'f'), 'other');
  const r = run('--compare', a, b);
  assert.equal(r.code, 1);
  assert.match(r.out, /^-f /m);
  assert.match(r.out, /^\+f /m);
});

test('missing dir and file-as-dir exit 2', () => {
  const a = tmp();
  writeFileSync(join(a, 'file'), 'x');
  let r = run('--compare', a, join(a, 'nope'));
  assert.equal(r.code, 2);
  assert.match(r.err, /not a directory or missing/);
  r = run(join(a, 'file'));
  assert.equal(r.code, 2);
  assert.match(r.err, /not a directory or missing/);
  assert.equal(run('--compare', a).code, 2);
});

test('newline in a path exits 2', () => {
  const d = tmp();
  writeFileSync(join(d, 'a\nb'), 'x');
  const r = run(d);
  assert.equal(r.code, 2);
  assert.match(r.err, /newline/);
});

test('a large diff read through a pipe is complete', () => {
  const a = tmp(), b = tmp();
  for (let i = 0; i < 4000; i++) writeFileSync(join(a, `f${String(i).padStart(4, '0')}`), 'x');
  const r = run('--compare', a, b);
  assert.equal(r.code, 1);
  assert.equal(lines(r.out).length, 4002); // 2 header lines + 4000 removed files
});

test('compare: a changed file shows as one removed and one added line, in path order', () => {
  const a = tmp(), b = tmp();
  writeFileSync(join(a, 'only-a'), '1'); writeFileSync(join(a, 'same'), 's'); writeFileSync(join(a, 'z'), 'old');
  writeFileSync(join(b, 'only-b'), '2'); writeFileSync(join(b, 'same'), 's'); writeFileSync(join(b, 'z'), 'new');
  const r = run('--compare', a, b);
  assert.equal(r.code, 1);
  assert.deepEqual(lines(r.out).slice(2).map((l) => l[0] + l.split(' ').slice(3).join(' ')),
    ['-only-a', '+only-b', '-z', '+z']);
});

test('special files are listed as type o', { skip: process.platform === 'win32' }, () => {
  const d = tmp();
  const r0 = spawnSync('mkfifo', [join(d, 'pipe')], { timeout: 10000 });
  assert.equal(r0.status, 0);
  assert.deepEqual(lines(run(d).out), ['o - - pipe']);
});

test('unreadable directory exits 2', { skip: process.platform === 'win32' || process.getuid?.() === 0 }, () => {
  const d = tmp();
  mkdirSync(join(d, 'locked')); chmodSync(join(d, 'locked'), 0o000);
  try {
    const r = run(d);
    assert.equal(r.code, 2);
    assert.match(r.err, /^error: /m);
  } finally { chmodSync(join(d, 'locked'), 0o755); }
});

test('usage errors exit 2: unknown option, missing --exclude value, missing first root', () => {
  const d = tmp();
  assert.equal(run(d, '--bogus').code, 2);
  assert.equal(run(d, '--exclude').code, 2);
  assert.equal(run('--compare', join(d, 'nope'), d).code, 2);
});

test('exclude with leading or doubled slashes is normalised; nested exclude under an excluded dir does not warn', () => {
  const d = tmp();
  mkdirSync(join(d, 'sub')); writeFileSync(join(d, 'sub', 'f'), 'f');
  writeFileSync(join(d, 'keep'), 'k');
  const r = run(d, '--exclude', '/sub', '--exclude', 'sub//f');
  assert.equal(r.code, 0);
  assert.deepEqual(paths(r.out), ['keep']);
  assert.doesNotMatch(r.err, /matched nothing/);
});
