#!/usr/bin/env node
// Byte-level CR check for CI: lists every text file under <dir> that contains a CR (0x0D) byte.
// Binary files (a NUL byte in the first 8 KiB) are skipped. Node instead of grep, because Git for Windows'
// bash can mangle a "\r" pattern argument, which makes grep match every file.
// Exit: 0 no CR, 1 CR found, 2 usage or read error.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root || process.argv.length > 3) {
  process.stderr.write('usage: find-cr.mjs <dir>\n');
  process.exit(2);
}

const hits = [];
function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const st = lstatSync(p);
    if (st.isDirectory()) walk(p);
    else if (st.isFile()) {
      const buf = readFileSync(p);
      if (buf.subarray(0, 8192).includes(0)) continue;
      if (buf.includes(0x0d)) hits.push(p);
    }
  }
}

try {
  if (!lstatSync(root).isDirectory()) throw new Error(`${root}: not a directory`);
  walk(root);
} catch (e) {
  process.stderr.write(`error: ${e.message}\n`);
  process.exit(2);
}
if (hits.length) {
  process.stdout.write(hits.join('\n') + '\n');
  process.exit(1);
}
process.exit(0);
