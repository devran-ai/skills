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
    if (process.platform !== 'win32') assert.ok(statSync(join(dir, 'root/sub/run.sh')).mode & 0o100); // no exec bit on Windows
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

// Raw central-directory access, independent of readZip.
function centralEntries(buf) {
  const eocd = buf.length - 22;
  assert.equal(buf.readUInt32LE(eocd), 0x06054b50);
  let p = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = buf.readUInt16LE(eocd + 10); n > 0; n--) {
    const nlen = buf.readUInt16LE(p + 28);
    out.push({
      name: buf.toString('utf8', p + 46, p + 46 + nlen),
      flags: buf.readUInt16LE(p + 8),
      external: buf.readUInt32LE(p + 38),
    });
    p += 46 + nlen;
  }
  return out;
}

test('non-ASCII names set the UTF-8 flag (0x0800); ASCII names do not', () => {
  const buf = writeZip([{ name: 'r/plain.txt', data: Buffer.from('a') }, { name: 'r/ünï-ş.txt', data: Buffer.from('b') }], { mtime: FIXED_DATE });
  const byName = Object.fromEntries(centralEntries(buf).map((e) => [e.name, e]));
  assert.equal(byName['r/plain.txt'].flags & 0x0800, 0);
  assert.equal(byName['r/ünï-ş.txt'].flags & 0x0800, 0x0800);
  assert.equal(buf.readUInt16LE(6) & 0x0800, 0, 'first local header (ASCII) has no flag');
});

test('external attributes carry the unix file type and mode (and the DOS directory bit)', () => {
  const buf = writeZip([
    { name: 'r/', dir: true }, { name: 'r/x.sh', data: Buffer.from('#!/bin/sh\n'), mode: 0o755 }, { name: 'r/y.txt', data: Buffer.from('y') },
  ], { mtime: FIXED_DATE });
  const byName = Object.fromEntries(centralEntries(buf).map((e) => [e.name, e]));
  assert.equal(byName['r/x.sh'].external >>> 16, 0o100755);
  assert.equal(byName['r/y.txt'].external >>> 16, 0o100644);
  assert.equal(byName['r/'].external >>> 16, 0o040755);
  assert.equal(byName['r/'].external & 0x10, 0x10);
  assert.equal(buf.readUInt16LE(buf.readUInt32LE(buf.length - 6) + 4) >> 8, 3, 'made by Unix');
});

test('more than 65535 entries and names longer than 65535 bytes fail with a clear message', () => {
  const many = Array.from({ length: 65536 }, (_, i) => ({ name: `r/f${i}`, data: Buffer.alloc(0) }));
  assert.throws(() => writeZip(many, { mtime: FIXED_DATE }), /too many entries.*65536.*max 65535/);
  const longName = `r/${'a'.repeat(65535)}`;
  assert.throws(() => writeZip([{ name: longName, data: Buffer.from('x') }], { mtime: FIXED_DATE }), /entry name too long.*65537 bytes/);
  // The limits themselves are accepted.
  assert.doesNotThrow(() => writeZip(many.slice(0, 65535), { mtime: FIXED_DATE }));
  assert.doesNotThrow(() => writeZip([{ name: 'a'.repeat(65535), data: Buffer.from('x') }], { mtime: FIXED_DATE }));
});
