// Plugin suites: runs every imported plugin test, one child process per suite, as node:test cases.
// Started by tests/run-plugin-tests.mjs (which adds --experimental-test-coverage); can also be run by itself:
//   node --test tests/plugin-suites.mjs
// Light suites (no browser, no npm install) always run. Full suites need tests/test-port/node_modules and a
// Chromium; they run only when PLUGIN_TESTS_FULL=1. Every suite has its own timeout and is killed as a whole
// process tree on timeout. Nothing here starts the repository's own unit-test runner (tests/scripts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TP = join(ROOT, "tests", "test-port");
const NM = join(TP, "node_modules");
const FULL = process.env.PLUGIN_TESTS_FULL === "1";
const MIN = 60 * 1000;

if (process.env.PLUGIN_SUITES_ACTIVE === "1") throw new Error("plugin-suites.mjs started from inside a suite; refusing to recurse");
process.env.PLUGIN_SUITES_ACTIVE = "1";

// Kills the child and everything it started (servers, browsers) when the suite ends or times out.
function killTree(child) {
  if (!child.pid) return;
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(-child.pid, "SIGKILL");
  } catch { /* already gone */ }
}

function run(cmd, args, { timeoutMs, env = {}, cwd = ROOT }) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: "inherit", detached: process.platform !== "win32" });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; console.error(`TIMEOUT after ${timeoutMs / 1000}s: ${cmd} ${args.join(" ")}`); killTree(child); }, timeoutMs);
    child.on("error", (e) => { clearTimeout(timer); console.error(`cannot start ${cmd}: ${e.message}`); done({ code: 127, timedOut }); });
    child.on("close", (code) => { clearTimeout(timer); killTree(child); done({ code, timedOut }); });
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

const T = (name, opts, fn) => test(name, opts, fn);

// ---------------------------------------------------------------- light suites: every OS, no network
T("test-port unit: pure helpers, proof levels, generated CI files, report (44 checks)", { timeout: 5 * MIN }, async () => {
  const r = await run(process.execPath, [join(TP, "unit.mjs")], { timeoutMs: 4 * MIN });
  assert.equal(r.code, 0, "tests/test-port/unit.mjs failed");
});

for (const f of ["test_check_effective_config.py", "test_pega_scripts.py"]) {
  T(`casework: ${f}`, { timeout: 5 * MIN, skip: PY ? false : "no Python 3 on PATH" }, async () => {
    const r = await run(PY.cmd, [...PY.pre, join(ROOT, "tests", "casework", f)], { timeoutMs: 4 * MIN });
    assert.equal(r.code, 0, `tests/casework/${f} failed`);
  });
}

T("author-voice: test_author_voice_lint.py", { timeout: 5 * MIN, skip: PY ? false : "no Python 3 on PATH" }, async () => {
  const f = join(ROOT, "tests", "author-voice", "test_author_voice_lint.py");
  const r = await run(PY.cmd, [...PY.pre, f], { timeoutMs: 4 * MIN });
  assert.equal(r.code, 0, "tests/author-voice/test_author_voice_lint.py failed");
});

T("author-voice: lint.py line coverage (stdlib trace; figure printed in the log)", { timeout: 6 * MIN, skip: PY ? false : "no Python 3 on PATH" }, async () => {
  const r = await run(PY.cmd, [...PY.pre, join(ROOT, "tests", "author-voice", "trace_coverage.py")], { timeoutMs: 5 * MIN });
  assert.equal(r.code, 0, "tests/author-voice/trace_coverage.py failed (suite failed or no coverage figure)");
});

// ---------------------------------------------------------------- full suites: browser and npm needed (Linux leg in CI)
// Two lanes run at the same time (PLUGIN_TESTS_LANES=1 runs everything one after the other): the two long suites
// (e2e, style2) mutate every check with one Playwright run per mutant. Each suite has its own work folder, its own
// servers on free ports and its own timeout, so lanes do not share anything but the read-only node_modules.
const LANES = Math.max(1, Number(process.env.PLUGIN_TESTS_LANES || 2));
const skipFull = FULL ? false : "full mode only (PLUGIN_TESTS_FULL=1)";
const needNm = () => assert.ok(existsSync(join(NM, "@playwright", "test")), `${NM} is missing: run npm ci in tests/test-port (the runner does this in full mode)`);
const suite = (file, extra, minutes) => async () => {
  needNm();
  const r = await run(process.execPath, [join(TP, file), "--node-modules", NM, ...extra], { timeoutMs: minutes * MIN });
  assert.equal(r.code, 0, `tests/test-port/${file} failed`);
};
const FULL_SUITES = [
  { lane: 0, name: "test-port e2e: extract, generate, tsc, run, mutation, update, layered, BDD", file: "e2e.mjs", extra: [], minutes: 45 },
  { lane: 1, name: "test-port style2: second fixture style, Blueprint A and B, mutation sample (every check with PLUGIN_TESTS_DEPTH=deep)", file: "style2.mjs", extra: [], minutes: 45 },
  { lane: 1, name: "test-port constructs: unsupported Tosca constructs end as failing tests, Keep or reported gaps", file: "constructs.mjs", extra: [], minutes: 10 },
  { lane: 1, name: "test-port existing: five existing projects, patches, the Playwright 1.44.1 floor", file: "existing.mjs", extra: ["--floor"], minutes: 15 },
  { lane: 1, name: "test-port pool: account pools and CI shards on the Pega layer", file: "pool.mjs", extra: [], minutes: 10 },
  { lane: 1, name: "test-port ci-proof: both blueprints build with their generated CI pipeline", file: "ci-proof.mjs", extra: [], minutes: 6 },
];
// One top-level test whose subtests are the lanes; a lane runs its suites in order.
test("full suites (Playwright, local fixture apps)", { skip: skipFull, concurrency: LANES, timeout: 95 * MIN }, async (t) => {
  const lanes = [...new Set(FULL_SUITES.map((x) => x.lane))].map((l) => FULL_SUITES.filter((x) => x.lane === l));
  // With one lane everything runs in order; with two or more, the lanes start together.
  const groups = LANES >= 2 ? lanes : [FULL_SUITES];
  await Promise.all(groups.map((g, i) => t.test(`lane ${i + 1}`, { concurrency: 1 }, async (lt) => {
    for (const x of g) await lt.test(x.name, { timeout: (x.minutes + 1) * MIN }, suite(x.file, x.extra, x.minutes));
  })));
});
