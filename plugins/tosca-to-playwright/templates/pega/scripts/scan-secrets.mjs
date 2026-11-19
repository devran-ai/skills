#!/usr/bin/env node
// Fails when a configured persona password appears in any report, trace or log artifact. Prints counts and file
// names only, never a value. Reads zip archives (traces, HTML report data) as well as text files.
// Usage: node scripts/scan-secrets.mjs [folder ...]   (default: playwright-report test-results blob-report)
//        node scripts/scan-secrets.mjs --self-test     (positive control: plants a secret and must find it in a text file,
//                                                     a zip archive and an HTML report with embedded data; CI runs it first)
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const root = process.cwd();
const envFile = process.env.DOTENV_PATH ?? join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const names = new Set();
const configFolder = 'config';
const envDir = join(root, configFolder, 'environments');
for (const f of existsSync(envDir) ? readdirSync(envDir).filter((x) => x.endsWith('.json')) : []) {
  const cfg = JSON.parse(readFileSync(join(envDir, f), 'utf8'));
  for (const pool of Object.values(cfg.personas ?? {})) for (const a of Array.isArray(pool) ? pool : [pool]) if (a.passwordVariable) names.add(a.passwordVariable);
}
// Also every password or secret variable that .env.example names (Tosca password TCPs, step secrets).
for (const example of [join(root, '.env.example'), join(root, '.env.tosca.example')]) if (existsSync(example)) for (const m of readFileSync(example, 'utf8').matchAll(/^([A-Z][A-Z0-9_]*(?:PASSWORD|SECRET)[A-Z0-9_]*)=/gm)) names.add(m[1]);
const selfTest = process.argv.includes('--self-test');
// In the self-test the finds are expected: they prove the scanner works.
const found = selfTest ? 'planted secret found (expected)' : 'SECRET FOUND';
// The self-test plants a random value, so it proves the scanner without any real secret.
const secrets = selfTest ? [`t2p-planted-${randomBytes(6).toString('hex')}`] : [...names].map((n) => process.env[n]).filter((v) => typeof v === 'string' && v.length >= 4);
// In CI the secret store must reach the scan: names known but no value set means the scan would check nothing (L2).
if (secrets.length === 0 && process.env.CI && names.size > 0) { console.error(`scan-secrets: ${names.size} password variable name(s) known, but none has a value in this CI job: pass the secret store to this step (env), or the scan checks nothing`); process.exit(1); }
if (secrets.length === 0) { console.log(`scan-secrets: no password values configured in this shell (${names.size} variable name(s) known); nothing to scan for`); process.exit(0); }
const variants = secrets.flatMap((s) => [Buffer.from(s, 'utf8'), Buffer.from(JSON.stringify(s).slice(1, -1), 'utf8'), Buffer.from(encodeURIComponent(s), 'utf8'), Buffer.from(Buffer.from(s, 'utf8').toString('base64'), 'utf8')]);
const hit = (buf) => variants.some((v) => buf.includes(v));

// Minimal zip reader (stored and deflated entries), enough for Playwright trace and report archives.
function zipEntries(buf) {
  const out = [];
  let i = 0;
  while ((i = buf.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), i)) !== -1) {
    const method = buf.readUInt16LE(i + 8), csize = buf.readUInt32LE(i + 18), nlen = buf.readUInt16LE(i + 26), xlen = buf.readUInt16LE(i + 28);
    const name = buf.subarray(i + 30, i + 30 + nlen).toString();
    const start = i + 30 + nlen + xlen;
    const data = buf.subarray(start, start + csize);
    try { out.push({ name, data: method === 8 ? inflateRawSync(data) : data }); } catch { out.push({ name, data }); }
    i = start + Math.max(csize, 1);
  }
  return out;
}

const args = process.argv.slice(2).filter((a) => a !== '--self-test');
const folders = args.length ? args : ['playwright-report', 'test-results', 'blob-report'];
let files = 0, findings = 0;
function scan(path) {
  if (!existsSync(path)) return;
  if (statSync(path).isDirectory()) { for (const f of readdirSync(path)) scan(join(path, f)); return; }
  files++;
  const buf = readFileSync(path);
  if (hit(buf)) { findings++; console.log(`${found} in ${path}`); return; }
  if (buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) for (const e of zipEntries(buf)) if (hit(e.data)) { findings++; console.log(`${found} in ${path} :: ${e.name}`); }
  // The HTML report embeds its data as base64 zip text inside index.html.
  const b64 = /data:application\/zip;base64,([A-Za-z0-9+/=]+)/g;
  for (const m of buf.toString('latin1').matchAll(b64)) for (const e of zipEntries(Buffer.from(m[1], 'base64'))) if (hit(e.data)) { findings++; console.log(`${found} in ${path} (embedded report data) :: ${e.name}`); }
}
if (selfTest) {
  // A stored zip entry with the secret, alone and embedded as base64 in an HTML page (as the HTML report does).
  const zip = (name, data) => { const n = Buffer.from(name), d = Buffer.from(data), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(0, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28); return Buffer.concat([h, n, d]); };
  const dir = mkdtempSync(join(tmpdir(), 't2p-scan-'));
  try {
    writeFileSync(join(dir, 'step.txt'), `Fill "${secrets[0]}"`);
    writeFileSync(join(dir, 'trace.zip'), zip('trace.trace', `{"params":{"value":"${secrets[0]}"}}`));
    writeFileSync(join(dir, 'index.html'), `<script>window.data = "data:application/zip;base64,${zip('report.json', secrets[0]).toString('base64')}";</script>`);
    scan(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const ok = findings === 3;
  console.log(`scan-secrets self-test: ${findings} of 3 planted secrets found${ok ? '' : ': THE SCANNER DOES NOT WORK'}`);
  process.exit(ok ? 0 : 1);
}
for (const f of folders) scan(resolve(root, f));
console.log(`scan-secrets: ${files} files scanned, ${findings} finding(s), ${secrets.length} secret value(s) checked`);
process.exit(findings ? 1 : 0);
