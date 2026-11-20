import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { guardOutput, writeAllSync } from '../../scripts/lib/io.mjs';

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

test('exec bit gives 755, otherwise 644; --no-mode gives -', { skip: process.platform === 'win32' && 'Windows has no exec bit' }, () => {
  const d = tmp();
  writeFileSync(join(d, 'x.sh'), 'x'); chmodSync(join(d, 'x.sh'), 0o755);
  writeFileSync(join(d, 'y.txt'), 'y'); chmodSync(join(d, 'y.txt'), 0o644);
  assert.deepEqual(lines(run(d).out), [`f 755 ${sha('x')} x.sh`, `f 644 ${sha('y')} y.txt`]);
  assert.deepEqual(lines(run(d, '--no-mode').out), [`f - ${sha('x')} x.sh`, `f - ${sha('y')} y.txt`]);
});

test('symlinks, including dangling, are hashed from the target string', { skip: process.platform === 'win32' && 'Windows stores symlink targets with backslashes and needs extra privileges' }, () => {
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

test('newline in a path exits 2', { skip: process.platform === 'win32' && 'NTFS does not allow a newline in a file name' }, () => {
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

test('large output (> pipe buffer) through a pipe is complete', () => {
  const d = tmp();
  for (let i = 0; i < 3000; i++) writeFileSync(join(d, `${'n'.repeat(60)}${String(i).padStart(5, '0')}`), 'x');
  const r = run(d);
  assert.equal(r.code, 0);
  assert.ok(r.out.length > 400_000);
  assert.equal(lines(r.out).length, 3000);
  assert.ok(r.out.endsWith('\n'));
});

test('writeAllSync loops on partial writes', () => {
  const chunks = [];
  const write = (fd, buf, off, len) => { const n = Math.min(3, len); chunks.push(buf.subarray(off, off + n).toString()); return n; };
  writeAllSync(1, 'hello world\n', { write });
  assert.equal(chunks.join(''), 'hello world\n');
  assert.ok(chunks.length > 1);
});

test('writeAllSync retries on EAGAIN, then continues; gives up after maxRetries', () => {
  const got = [];
  let calls = 0, waits = 0;
  const write = (fd, buf, off, len) => {
    calls++;
    if (calls % 2 === 1) { const e = new Error('again'); e.code = 'EAGAIN'; throw e; }
    const n = Math.min(4, len); got.push(buf.subarray(off, off + n).toString()); return n;
  };
  writeAllSync(1, 'abcdefghij', { write, wait: () => { waits++; } });
  assert.equal(got.join(''), 'abcdefghij');
  assert.ok(waits >= 3);
  const always = () => { const e = new Error('again'); e.code = 'EAGAIN'; throw e; };
  assert.throws(() => writeAllSync(1, 'x', { write: always, wait: () => {}, maxRetries: 5 }), { code: 'EAGAIN' });
  const other = () => { const e = new Error('boom'); e.code = 'EIO'; throw e; };
  assert.throws(() => writeAllSync(1, 'x', { write: other, wait: () => {} }), { code: 'EIO' });
});

test('an excluded path containing a newline does not abort; a non-excluded one still does', { skip: process.platform === 'win32' && 'NTFS does not allow a newline in a file name' }, () => {
  const d = tmp();
  writeFileSync(join(d, 'a\nb'), 'x'); writeFileSync(join(d, 'keep'), 'k');
  const r = run(d, '--exclude', 'a\nb');
  assert.equal(r.code, 0);
  assert.deepEqual(paths(r.out), ['keep']);
  assert.match(r.err, /excluded: "a\\nb"/);
  assert.equal(run(d).code, 2);
});

test('an exclude that normalises to the empty path is a usage error', () => {
  const d = tmp();
  writeFileSync(join(d, 'f'), 'x');
  for (const x of ['', '/', './', './/', '//']) {
    const r = run(d, '--exclude', x);
    assert.equal(r.code, 2, JSON.stringify(x));
    assert.match(r.err, /empty path/);
    assert.equal(r.out, '');
  }
});

test('compare mode labels excluded and unmatched-exclude messages with their root; single-dir output is unchanged', () => {
  const a = tmp(), b = tmp();
  mkdirSync(join(b, '.in_use')); writeFileSync(join(a, 'f'), 'x'); writeFileSync(join(b, 'f'), 'x');
  const r = run('--compare', a, b, '--exclude', '.in_use', '--exclude', 'nothing');
  assert.equal(r.code, 0);
  assert.ok(r.err.includes(`excluded: .in_use [${b}]\n`));
  assert.ok(r.err.includes(`warning: exclude matched nothing: nothing [${a}]\n`));
  assert.ok(r.err.includes(`warning: exclude matched nothing: nothing [${b}]\n`));
  assert.ok(!r.err.includes(`excluded: .in_use [${a}]`));
  assert.ok(r.err.includes(`warning: exclude matched nothing: .in_use [${a}]`));
  const single = run(b, '--exclude', '.in_use', '--exclude', 'nothing');
  assert.equal(single.err, 'excluded: .in_use\nwarning: exclude matched nothing: nothing\n');
});

test('guardOutput: an escaping write error (EAGAIN after the retry limit, EPIPE) is exit 2, never 1; normal codes pass through', () => {
  const reports = [];
  const report = (t) => reports.push(t);
  const always = (code) => () => { const e = new Error(`write ${code}`); e.code = code; throw e; };
  for (const code of ['EAGAIN', 'EPIPE']) {
    const exit = guardOutput(() => { writeAllSync(1, 'x', { write: always(code), wait: () => {}, maxRetries: 3 }); return 0; }, { report });
    assert.equal(exit, 2, code);
  }
  assert.equal(reports.length, 2);
  assert.match(reports[0], /^error: /);
  assert.equal(guardOutput(() => 0, { report }), 0);
  assert.equal(guardOutput(() => 1, { report }), 1);
});
