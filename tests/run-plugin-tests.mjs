#!/usr/bin/env node
// Runs every plugin suite from the repository root and prints Node's built-in coverage for the plugins' script modules.
//
//   node tests/run-plugin-tests.mjs            light mode: no browser, no npm install (unit, casework, author-voice)
//   node tests/run-plugin-tests.mjs --full     also the Playwright suites of test-port (npm ci + Chromium first)
//   PLUGIN_TESTS_FULL=1 node tests/run-plugin-tests.mjs    same as --full (CI: Linux leg, push and manual runs only)
// Options: --no-install (skip npm ci / browser install: they must be there already), --no-coverage,
//   --deep (with --full: the long mutation passes of style2.mjs too, about 40 minutes on a laptop; CI runs lean),
//   --floor (with --full, local only: existing.mjs also installs Playwright 1.44.1 and TypeScript 5.4.5 from the npm
//   registry without a lockfile; never in CI).
//
// The suites themselves are tests/plugin-suites.mjs (one child process per suite, per-suite timeout). Every limit
// nests inside the next one (tests/plugin-limits.mjs), so a hung suite is named by plugin-suites.mjs before this
// runner's own cap fires. The cap and a SIGTERM/SIGINT here do the same thing: SIGTERM the whole process group so the
// suites remove their temp folders and stop their servers, then SIGKILL after a grace period.
// This runner never starts the repository's own unit-test runner (.github/scripts/run-unit-tests.sh): that one runs
// tests/scripts, and a runner that started itself again crashed a machine once. A guard variable refuses re-entry.
// Exit code: 0 all suites passed, 1 a suite failed or the cap fired, 2 setup failed.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanWork } from "./test-port/fixtures/tmp.mjs";
import { BROWSER_INSTALL_CAP_MIN, MIN, NPM_CI_CAP_MIN, RUNNER_CAP_MIN, TEST_TIMEOUT_MIN } from "./plugin-limits.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TP = join(ROOT, "tests", "test-port");
const args = new Set(process.argv.slice(2));
const FULL = args.has("--full") || process.env.PLUGIN_TESTS_FULL === "1";
const INSTALL = !args.has("--no-install");
const DEEP = args.has("--deep");
const FLOOR = args.has("--floor");
// Coverage via NODE_V8_COVERAGE reaches every child process, so the scripts that the suites start are measured.
// Not enabled on Windows: the include globs are untested there and the figures are the same code as on Linux.
const COVERAGE = !args.has("--no-coverage") && process.platform !== "win32";
const GRACE_MS = 25 * 1000;
// Test hook: PLUGIN_TESTS_CAP_SECONDS forces a tiny outer cap (used to prove that nothing survives a timeout).
const CAP_MS = process.env.PLUGIN_TESTS_CAP_SECONDS ? Number(process.env.PLUGIN_TESTS_CAP_SECONDS) * 1000 : RUNNER_CAP_MIN(FULL) * MIN;

if (process.env.PLUGIN_TESTS_RUNNER_ACTIVE === "1") { console.error("run-plugin-tests.mjs is already running (re-entry refused)"); process.exit(2); }
process.env.PLUGIN_TESTS_RUNNER_ACTIVE = "1";
if (process.cwd() !== ROOT) process.chdir(ROOT);

// One temp root for everything this run starts (suite work folders, Playwright browser profiles, the mutation journals
// of the plugin, Python temp folders): children get it as TMPDIR / TEMP / TMP, and it is removed when the run ends,
// also after a timeout. T2P_KEEP=1 keeps it for inspection.
const TMPROOT = mkdtempSync(join(realpathSync(tmpdir()), "plugin-tests-"));
const TMPENV = { TMPDIR: TMPROOT, TEMP: TMPROOT, TMP: TMPROOT };
// After SIGINT/SIGTERM the run ends with 130/143, whichever path reaches finish() first.
let stopCode = null;
const finish = (code) => { if (process.env.T2P_KEEP !== "1") cleanWork(TMPROOT); process.exit(stopCode ?? code); };

// The one running child. It leads its own process group (POSIX), and everything below it stays in that group.
let current = null;
function stopTree(child, force) {
  if (!child?.pid) return;
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(-child.pid, force ? "SIGKILL" : "SIGTERM");
  } catch { /* already gone */ }
}
function run(cmd, cmdArgs, { cwd = ROOT, env = {}, timeoutMs, shell = false }) {
  return new Promise((done) => {
    const child = spawn(cmd, cmdArgs, { cwd, env: { ...process.env, ...TMPENV, ...env }, stdio: "inherit", detached: process.platform !== "win32", shell });
    current = child;
    let timedOut = false, killer = null;
    const timer = setTimeout(() => {
      timedOut = true;
      console.error(`TIMEOUT after ${Math.round(timeoutMs / 1000)} s (runner cap): ${cmd} ${cmdArgs.join(" ")}; sending SIGTERM to the process group, SIGKILL after ${GRACE_MS / 1000} s`);
      stopTree(child, false);
      killer = setTimeout(() => stopTree(child, true), GRACE_MS);
    }, timeoutMs);
    child.on("error", (e) => { clearTimeout(timer); clearTimeout(killer); console.error(`cannot start ${cmd}: ${e.message}`); done({ code: 127, timedOut }); });
    child.on("close", (code) => {
      clearTimeout(timer); clearTimeout(killer);
      stopTree(child, true); // whatever is still in the group (nothing, normally)
      current = null;
      done({ code, timedOut });
    });
  });
}
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.error(`${sig} received: stopping the test process group`);
    stopCode ??= sig === "SIGINT" ? 130 : 143;
    stopTree(current, false);
    setTimeout(() => { stopTree(current, true); finish(stopCode); }, GRACE_MS).unref();
  });
}
const group = (title, fn) => { if (process.env.GITHUB_ACTIONS) console.log(`::group::${title}`); return fn().finally(() => { if (process.env.GITHUB_ACTIONS) console.log("::endgroup::"); }); };

const t0 = Date.now();
console.log(`plugin tests: ${FULL ? `FULL (light suites + Playwright suites of test-port, ${DEEP ? "deep" : "lean"} mutation passes${FLOOR ? ", floor install" : ""})` : "light (no browser, no npm install)"}; coverage ${COVERAGE ? "on" : "off"}; ${process.platform}, Node ${process.versions.node}`);

if (FULL && INSTALL) {
  if (!existsSync(join(TP, "node_modules", "@playwright", "test"))) {
    // npm is a .cmd file on Windows, which only a shell can start; the arguments are fixed.
    const r = await group("npm ci (tests/test-port)", () => run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: TP, timeoutMs: NPM_CI_CAP_MIN * MIN, shell: process.platform === "win32" }));
    if (r.code !== 0) { console.error(r.timedOut ? "npm ci hung in tests/test-port" : "npm ci failed in tests/test-port"); finish(2); }
  }
  // --with-deps installs the system libraries Chromium needs (apt, needs sudo): only on a Linux CI machine.
  const deps = process.env.CI && process.platform === "linux" ? ["--with-deps"] : [];
  const r = await group("playwright install chromium", () => run(process.execPath, [join(TP, "node_modules", "@playwright", "test", "cli.js"), "install", ...deps, "chromium"], { cwd: TP, timeoutMs: BROWSER_INSTALL_CAP_MIN * MIN }));
  if (r.code !== 0) { console.error(r.timedOut ? "playwright install chromium hung" : "playwright install chromium failed"); finish(2); }
}

const nodeArgs = ["--test", `--test-timeout=${TEST_TIMEOUT_MIN(FULL) * MIN}`];
if (COVERAGE) {
  nodeArgs.push("--experimental-test-coverage", "--test-coverage-include=plugins/test-port/scripts/**", "--test-coverage-include=plugins/casework/skills/casework/scripts/*.mjs");
}
nodeArgs.push("tests/plugin-suites.mjs");
const r = await run(process.execPath, nodeArgs, { env: { PLUGIN_TESTS_FULL: FULL ? "1" : "0", PLUGIN_TESTS_DEPTH: DEEP ? "deep" : "lean", PLUGIN_TESTS_FLOOR: FLOOR ? "1" : "0" }, timeoutMs: CAP_MS });
const secs = Math.round((Date.now() - t0) / 1000);
console.log(`\nplugin tests ${r.code === 0 && !r.timedOut ? "PASSED" : "FAILED"}${r.timedOut ? " (runner cap reached)" : ""} in ${secs}s (${FULL ? "full" : "light"} mode)`);
finish(r.code === 0 && !r.timedOut ? 0 : 1);
