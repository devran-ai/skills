// Minimal deterministic ZIP writer and reader (Node stdlib only, no Zip64).
//
// Writer: entries are sorted by UTF-8 byte order, every directory has an explicit
// entry, all timestamps are one fixed instant, the Unix mode goes into the
// external attributes, and deflate uses a fixed level. The same input therefore
// always gives the same bytes (for the same Node/zlib build).
import { mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import zlib from 'node:zlib';

export const DEFLATE_LEVEL = 9;
const S_IFREG = 0o100000;
const S_IFDIR = 0o040000;
const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;

function dosDateTime(date) {
  const y = date.getUTCFullYear();
  if (y < 1980 || y > 2107) throw new Error(`timestamp out of DOS range: ${date.toISOString()}`);
  const time = (date.getUTCHours() << 11) | (date.getUTCMinutes() << 5) | (date.getUTCSeconds() >> 1);
  const day = ((y - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate();
  return { time, date: day };
}

// Orders entries by the UTF-8 bytes of their names.
export function compareNames(a, b) {
  return Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

/**
 * entries: [{ name, data?: Buffer, dir?: boolean, mode?: number }]
 * Directory names get a trailing "/". Returns a Buffer holding the ZIP.
 */
export function writeZip(entries, { mtime }) {
  if (!(mtime instanceof Date) || Number.isNaN(mtime.getTime())) throw new Error('mtime must be a valid Date');
  if (entries.length > 0xffff) throw new Error(`too many entries for a non-Zip64 archive: ${entries.length} (max 65535)`);
  const stamp = dosDateTime(mtime);
  const sorted = entries
    .map((e) => ({ ...e, name: e.dir && !e.name.endsWith('/') ? `${e.name}/` : e.name }))
    .sort((a, b) => compareNames(a.name, b.name));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].name === sorted[i - 1].name) throw new Error(`duplicate entry ${sorted[i].name}`);
  }
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const e of sorted) {
    const name = Buffer.from(e.name, 'utf8');
    if (name.length > 0xffff) throw new Error(`entry name too long: ${name.length} bytes (max 65535): ${e.name.slice(0, 60)}...`);
    const isDir = Boolean(e.dir);
    const raw = isDir ? Buffer.alloc(0) : e.data;
    if (!isDir && !Buffer.isBuffer(raw)) throw new Error(`entry ${e.name} needs a Buffer`);
    let method = 0;
    let payload = raw;
    if (raw.length > 0) {
      const deflated = zlib.deflateRawSync(raw, { level: DEFLATE_LEVEL });
      if (deflated.length < raw.length) { method = 8; payload = deflated; }
    }
    const crc = zlib.crc32(raw) >>> 0;
    const flags = /^[\x00-\x7f]*$/.test(e.name) ? 0 : 0x0800;
    const need = method === 8 ? 20 : 10;
    if (raw.length > 0xfffffffe || offset > 0xfffffffe) throw new Error('Zip64 is not supported');

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(SIG_LOCAL, 0);
    lh.writeUInt16LE(need, 4);
    lh.writeUInt16LE(flags, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(stamp.time, 10);
    lh.writeUInt16LE(stamp.date, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(payload.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(name.length, 26);
    lh.writeUInt16LE(0, 28);

    const perm = (e.mode ?? (isDir ? 0o755 : 0o644)) & 0o777;
    const external = (((isDir ? S_IFDIR : S_IFREG) | perm) << 16 | (isDir ? 0x10 : 0)) >>> 0;
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(SIG_CENTRAL, 0);
    ch.writeUInt16LE((3 << 8) | 20, 4); // made by: Unix, spec 2.0
    ch.writeUInt16LE(need, 6);
    ch.writeUInt16LE(flags, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(stamp.time, 12);
    ch.writeUInt16LE(stamp.date, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(payload.length, 20);
    ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(name.length, 28);
    ch.writeUInt16LE(0, 30); // extra
    ch.writeUInt16LE(0, 32); // comment
    ch.writeUInt16LE(0, 34); // disk
    ch.writeUInt16LE(0, 36); // internal attrs
    ch.writeUInt32LE(external, 38);
    ch.writeUInt32LE(offset, 42);

    locals.push(lh, name, payload);
    centrals.push(ch, name);
    offset += lh.length + name.length + payload.length;
  }
  const central = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(SIG_EOCD, 0);
  eocd.writeUInt16LE(sorted.length, 8);
  eocd.writeUInt16LE(sorted.length, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, central, eocd]);
}

/**
 * Parses a ZIP buffer. Returns [{ name, isDir, mode, method, crc, size, data() }]
 * in central-directory order. data() inflates and verifies the CRC.
 */
export function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === SIG_EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a ZIP file: end-of-central-directory record not found');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== SIG_CENTRAL) throw new Error('corrupt central directory');
    const madeBy = buf.readUInt16LE(p + 4);
    const method = buf.readUInt16LE(p + 10);
    const crc = buf.readUInt32LE(p + 16);
    const csize = buf.readUInt32LE(p + 20);
    const size = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const external = buf.readUInt32LE(p + 38);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + clen;
    const isDir = name.endsWith('/');
    const unixMode = (madeBy >> 8) === 3 ? (external >>> 16) & 0o777 : null;
    out.push({
      name, isDir, mode: unixMode, method, crc, size,
      data() {
        if (isDir) return Buffer.alloc(0);
        if (buf.readUInt32LE(lho) !== SIG_LOCAL) throw new Error(`corrupt local header for ${name}`);
        const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
        const payload = buf.subarray(start, start + csize);
        let raw;
        if (method === 0) raw = Buffer.from(payload);
        else if (method === 8) raw = zlib.inflateRawSync(payload);
        else throw new Error(`unsupported compression method ${method} for ${name}`);
        if (raw.length !== size) throw new Error(`size mismatch for ${name}`);
        if ((zlib.crc32(raw) >>> 0) !== crc) throw new Error(`CRC mismatch for ${name}`);
        return raw;
      },
    });
  }
  return out;
}

/** Extracts a ZIP buffer into destDir; rejects names that would escape it. */
export function extractZip(buf, destDir) {
  const root = resolve(destDir);
  mkdirSync(root, { recursive: true });
  for (const e of readZip(buf)) {
    const target = resolve(root, e.name);
    if (target !== root && !target.startsWith(root + sep)) throw new Error(`unsafe path in ZIP: ${e.name}`);
    if (e.isDir) { mkdirSync(target, { recursive: true }); continue; }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, e.data());
    if (e.mode !== null) chmodSync(target, e.mode & 0o111 ? 0o755 : 0o644);
  }
  return root;
}
