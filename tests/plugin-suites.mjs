// Plugin suites: runs every imported plugin test, one child process per suite, as node:test cases.
// Started by tests/run-plugin-tests.mjs (which adds --experimental-test-coverage); can also be run by itself:
//   node --test tests/plugin-suites.mjs
// Light suites (no browser, no npm install) always run. Full suites need tests/test-port/node_modules and a
// Chromium; they run only when PLUGIN_TESTS_FULL=1. Every suite has its own timeout. Children are NOT detached: they
// stay in the process group of the runner, so the runner can signal everything at once; on SIGTERM this file ends
// its tracked child trees (their own handlers remove temp folders and stop servers) before it exits.
// Nothing here starts the repository's own unit-test runner (tests/scripts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LANES, laneTimeoutMin, FULL_TEST_TIMEOUT_MIN, LIGHT_SUITE_MIN, MIN } from "./plugin-limits.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TP = join(ROOT, "tests", "test-port");
const NM = join(TP, "node_modules");
const FULL = process.env.PLUGIN_TESTS_FULL === "1";
const FLOOR = process.env.PLUGIN_TESTS_FLOOR === "1";
const SUITE_MS = LIGHT_SUITE_MIN * MIN;

if (process.env.PLUGIN_SUITES_ACTIVE === "1") throw new Error("plugin-suites.mjs started from inside a suite; refusing to recurse");
process.env.PLUGIN_SUITES_ACTIVE = "1";

// Children that are still running. Killing a tree: taskkill /T /F on Windows (needs the parent alive, so it runs on
// timeout and at exit, never after the parent is gone); the child's own SIGTERM handler on POSIX, SIGKILL after a grace.
const live = new Set();
function killTree(child, signal = "SIGTERM") {
  if (!child.pid) return;
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(child.pid, signal);
  } catch { /* already gone */ }
}
function killAll() {
  for (const c of live) killTree(c);
}
let ending = false;
function onSignal(sig) {
  if (ending) return;
  ending = true;
  killAll();
  // Grace for the children's cleanup, then force whatever is left and leave.
  setTimeout(() => { for (const c of live) killTree(c, "SIGKILL"); process.exit(sig === "SIGINT" ? 130 : 143); }, 8000).unref();
  const poll = setInterval(() => { if (live.size === 0) { clearInterval(poll); process.exit(sig === "SIGINT" ? 130 : 143); } }, 100);
}
process.on("SIGTERM", () => onSignal("SIGTERM"));
process.on("SIGINT", () => onSignal("SIGINT"));
process.on("exit", () => { for (const c of live) killTree(c, "SIGKILL"); });

function run(cmd, args, { timeoutMs, env = {}, cwd = ROOT }) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: "inherit" });
    live.add(child);
    let timedOut = false, killer = null;
    const timer = setTimeout(() => {
      timedOut = true;
      console.error(`TIMEOUT after ${Math.round(timeoutMs / 1000)}s: ${cmd} ${args.join(" ")}`);
      killTree(child);
      killer = setTimeout(() => killTree(child, "SIGKILL"), 8000);
    }, timeoutMs);
    child.on("error", (e) => { clearTimeout(timer); clearTimeout(killer); live.delete(child); console.error(`cannot start ${cmd}: ${e.message}`); done({ code: 127, timedOut }); });
    child.on("close", (code) => { clearTimeout(timer); clearTimeout(killer); live.delete(child); done({ code: timedOut && !code ? 124 : code, timedOut }); });
  });
}

// The first Python 3 on this machine: python3, python, or the Windows launcher.
function findPython() {
  for (const [cmd, pre] of [["python3", []], ["python", []], ["py", ["-3"]]]) {
    const r = spawnSync(cmd, [...pre, "-c", "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)"], { stdio: "ignore" });
    if (r.status === 0) return { cmd, pre };
  }
  return null;
}
const PY = findPython();
// On a CI machine a missing Python 3 is a failure, never a quiet skip (the suites would silently not run).
const pySkip = PY ? false : process.env.CI ? false : "no Python 3 on PATH";
const needPy = () => assert.ok(PY, "no Python 3.8+ on PATH (python3, python or py -3); the Python suites cannot run");

const T = (name, opts, fn) => test(name, opts, fn);

// ---------------------------------------------------------------- light suites: every OS, no network
T("test-port unit: pure helpers, proof levels, generated CI files, report (44 checks)", { timeout: SUITE_MS + MIN }, async () => {
  const r = await run(process.execPath, [join(TP, "unit.mjs")], { timeoutMs: SUITE_MS });
  assert.equal(r.code, 0, "tests/test-port/unit.mjs failed");
});

for (const f of ["test_check_effective_config.py", "test_pega_scripts.py"]) {
  T(`casework: ${f}`, { timeout: SUITE_MS + MIN, skip: pySkip }, async () => {
    needPy();
    const r = await run(PY.cmd, [...PY.pre, join(ROOT, "tests", "casework", f)], { timeoutMs: SUITE_MS });
    assert.equal(r.code, 0, `tests/casework/${f} failed`);
  });
}

T("author-voice: test_author_voice_lint.py", { timeout: SUITE_MS + MIN, skip: pySkip }, async () => {
  needPy();
  const f = join(ROOT, "tests", "author-voice", "test_author_voice_lint.py");
  const r = await run(PY.cmd, [...PY.pre, f], { timeoutMs: SUITE_MS });
  assert.equal(r.code, 0, "tests/author-voice/test_author_voice_lint.py failed");
});

T("author-voice: lint.py line coverage (stdlib trace; figure printed in the log)", { timeout: SUITE_MS + MIN, skip: pySkip }, async () => {
  needPy();
  const r = await run(PY.cmd, [...PY.pre, join(ROOT, "tests", "author-voice", "trace_coverage.py")], { timeoutMs: SUITE_MS });
  assert.equal(r.code, 0, "tests/author-voice/trace_coverage.py failed (suite failed or no coverage figure)");
});

// ---------------------------------------------------------------- full suites: browser and npm needed (Linux, push and manual runs in CI)
// Two lanes run at the same time: the long e2e suite alone, and the others one after the other. Each suite has its own
// work folder, its own servers on free ports and its own timeout, so lanes share only the read-only node_modules.
// The limits come from plugin-limits.mjs and nest strictly (suite < lane < this test < --test-timeout < runner cap).
const skipFull = FULL ? false : "full mode only (PLUGIN_TESTS_FULL=1)";
const needNm = () => assert.ok(existsSync(join(NM, "@playwright", "test")), `${NM} is missing: run npm ci in tests/test-port (the runner does this in full mode)`);
// --floor (PLUGIN_TESTS_FLOOR=1, local only) installs Playwright 1.44.1 and TypeScript 5.4.5 from the npm registry without a lockfile.
const extraFor = (file) => (file === "existing.mjs" && FLOOR ? ["--floor"] : []);
const suite = (x) => async () => {
  needNm();
  const r = await run(process.execPath, [join(TP, x.file), "--node-modules", NM, ...extraFor(x.file)], { timeoutMs: x.minutes * MIN });
  assert.equal(r.code, 0, `tests/test-port/${x.file} ${r.timedOut ? `hung (cap ${x.minutes} min)` : "failed"}`);
};
// One top-level test whose subtests are the lanes; a lane runs its suites in order.
test("full suites (Playwright, local fixture apps)", { skip: skipFull, concurrency: LANES.length, timeout: FULL_TEST_TIMEOUT_MIN * MIN }, async (t) => {
  await Promise.all(LANES.map((g, i) => t.test(`lane ${i + 1}`, { concurrency: 1, timeout: laneTimeoutMin(g) * MIN }, async (lt) => {
    for (const x of g) await lt.test(x.name, { timeout: (x.minutes + 1) * MIN }, suite(x));
  })));
});
