import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'manifest.mjs');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const tmp = () => mkdtempSync(join(tmpdir(), 'manifest-test-'));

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
