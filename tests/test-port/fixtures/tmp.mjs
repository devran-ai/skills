// A fresh work folder per run, always under the OS temp dir (or T2P_TMP), removed when the process ends.
// Never inside the repository and never inside an existing project folder.
import { lstatSync, mkdtempSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// realpath: the macOS temp dir is a symlink (/var -> /private/var). Playwright reports real paths in stack frames,
// and test-port's mutation check (verify.mjs framesOf) compares them with the unresolved project path. Resolving
// the base here keeps the run comparable on every OS; the plugin gap itself is recorded in the T-08 report.
export function makeWork(prefix) {
  const work = mkdtempSync(join(realpathSync(process.env.T2P_TMP || tmpdir()), prefix));
  if (process.env.T2P_KEEP !== "1") {
    process.on("exit", () => cleanWork(work));
    // A SIGTERM (runner cap, CI cancel) ends the process normally so the exit handler above runs; the work folder goes too.
    // The short delay lets child processes in the same group (SIGTERMed with us) stop writing before the folder is removed.
    for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(sig, () => setTimeout(() => process.exit(sig === "SIGINT" ? 130 : 143), 1500));
  }
  return work;
}

// Removes the links (node_modules symlinks or junctions point at the shared install) first, so the recursive delete
// can never reach the target of a link; then removes the folder.
function unlinkLinks(dir) {
  let names = [];
  try { names = readdirSync(dir); } catch { return; }
  for (const n of names) {
    const p = join(dir, n);
    let st;
    try { st = lstatSync(p); } catch { continue; }
    if (st.isSymbolicLink()) { try { rmSync(p, { force: true }); } catch { /* leave it */ } } else if (st.isDirectory()) unlinkLinks(p);
  }
}
export function cleanWork(work) {
  // Up to three passes: a child that is still stopping may write while the first pass runs.
  for (let i = 0; i < 3; i++) {
    try { unlinkLinks(work); rmSync(work, { recursive: true, force: true, maxRetries: 3 }); return; } catch { /* try again */ }
    const until = Date.now() + 500; while (Date.now() < until) { /* short wait: this runs inside an exit handler */ }
  }
}
