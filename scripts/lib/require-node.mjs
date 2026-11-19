// Side-effect import: stops the script with a clear error when Node is too old.
// zlib.crc32 (used by the ZIP writer) first appeared in Node 22.2.0.
export const MIN_NODE = [22, 2, 0];

export function nodeVersionOk(version, min = MIN_NODE) {
  const parts = String(version).replace(/^v/, '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const have = parts[i] ?? 0;
    if (have !== min[i]) return have > min[i];
  }
  return true;
}

if (!nodeVersionOk(process.versions.node)) {
  console.error(`error: Node ${MIN_NODE.join('.')} or later is required (found ${process.versions.node})`);
  process.exit(2);
}
