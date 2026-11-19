import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { extractZip, readZip, writeZip } from '../../scripts/lib/zip.mjs';
import { FIXED_DATE, cleanup, tempDir } from './fixtures.mjs';

const entries = () => [
  { name: 'root/z.txt', data: Buffer.from('zzz\n'.repeat(100)), mode: 0o644 },
  { name: 'root/', dir: true },
  { name: 'root/sub/run.sh', data: Buffer.from('#!/bin/sh\n'), mode: 0o755 },
  { name: 'root/sub/', dir: true },
  { name: 'root/a.txt', data: Buffer.alloc(0) },
  { name: 'root/ünï.txt', data: Buffer.from('utf8\n') },
];

test('same input gives identical bytes, regardless of entry order', () => {
  const a = writeZip(entries(), { mtime: FIXED_DATE });
  const b = writeZip(entries().reverse(), { mtime: FIXED_DATE });
  assert.ok(a.equals(b));
});

test('entries are sorted by UTF-8 bytes with explicit directory entries', () => {
  const names = readZip(writeZip(entries(), { mtime: FIXED_DATE })).map((e) => e.name);
  assert.deepEqual(names, ['root/', 'root/a.txt', 'root/sub/', 'root/sub/run.sh', 'root/z.txt', 'root/ünï.txt']);
});

test('round trip restores content, exec bit and directory flag', () => {
  const read = readZip(writeZip(entries(), { mtime: FIXED_DATE }));
  const byName = Object.fromEntries(read.map((e) => [e.name, e]));
  assert.equal(byName['root/z.txt'].data().toString(), 'zzz\n'.repeat(100));
  assert.equal(byName['root/z.txt'].method, 8, 'compressible file is deflated');
  assert.equal(byName['root/a.txt'].method, 0, 'empty file is stored');
  assert.equal(byName['root/sub/run.sh'].mode, 0o755);
  assert.equal(byName['root/z.txt'].mode, 0o644);
  assert.equal(byName['root/sub/'].isDir, true);
  assert.equal(byName['root/sub/'].mode, 0o755);
  assert.equal(byName['root/ünï.txt'].data().toString(), 'utf8\n');
});

test('timestamp is the fixed instant in UTC (DOS 2-second resolution)', () => {
  const buf = writeZip([{ name: 'r/', dir: true }], { mtime: new Date('2026-11-19T23:17:43Z') });
  // Local header: DOS time at offset 10, date at 12.
  const time = buf.readUInt16LE(10);
  const date = buf.readUInt16LE(12);
  assert.equal((date >> 9) + 1980, 2026);
  assert.equal((date >> 5) & 15, 11);
  assert.equal(date & 31, 19);
  assert.equal(time >> 11, 23);
  assert.equal((time >> 5) & 63, 17);
  assert.equal((time & 31) * 2, 42);
});

test('different content gives different bytes; duplicate names are rejected', () => {
  const a = writeZip([{ name: 'r/f', data: Buffer.from('1') }], { mtime: FIXED_DATE });
  const b = writeZip([{ name: 'r/f', data: Buffer.from('2') }], { mtime: FIXED_DATE });
  assert.ok(!a.equals(b));
  const dup = [{ name: 'r/f', data: Buffer.from('1') }, { name: 'r/f', data: Buffer.from('1') }];
  assert.throws(() => writeZip(dup, { mtime: FIXED_DATE }), /duplicate/);
});

test('extractZip writes files with the exec bit and rejects path traversal', () => {
  const dir = tempDir();
  try {
    extractZip(writeZip(entries(), { mtime: FIXED_DATE }), dir);
    assert.equal(readFileSync(join(dir, 'root/ünï.txt'), 'utf8'), 'utf8\n');
    assert.ok(statSync(join(dir, 'root/sub/run.sh')).mode & 0o100);
    assert.ok(!(statSync(join(dir, 'root/z.txt')).mode & 0o100));
    const evil = writeZip([{ name: '../escape.txt', data: Buffer.from('x') }], { mtime: FIXED_DATE });
    assert.throws(() => extractZip(evil, join(dir, 'out')), /unsafe path/);
    assert.ok(!existsSync(join(dir, 'escape.txt')));
  } finally { cleanup(dir); }
});

test('corrupt data is detected by the CRC check', () => {
  const buf = writeZip([{ name: 'r/f', data: Buffer.from('hello world') }], { mtime: FIXED_DATE });
  const i = buf.indexOf('hello world');
  buf[i] ^= 0xff; // stored payload (too small to deflate)
  assert.throws(() => readZip(buf).find((e) => e.name === 'r/f').data(), /CRC mismatch/);
});
