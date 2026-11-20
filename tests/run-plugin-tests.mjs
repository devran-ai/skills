#!/usr/bin/env node
// Runs every plugin suite from the repository root and prints Node's built-in coverage for the plugins' script modules.
//
//   node tests/run-plugin-tests.mjs            light mode: no browser, no npm install (unit, casework, author-voice)
//   node tests/run-plugin-tests.mjs --full     also the Playwright suites of test-port (npm ci + Chromium first)
//   PLUGIN_TESTS_FULL=1 node tests/run-plugin-tests.mjs    same as --full (CI sets this on the Linux leg only)
// Options: --no-install (skip npm ci / browser install: they must be there already), --no-coverage,
//   --deep (with --full: the long mutation passes of style2.mjs too, about 40 minutes on a laptop; CI runs lean).
//
// The suites themselves are tests/plugin-suites.mjs (one child process per suite, per-suite timeout, process-tree kill).
// This runner never starts the repository's own unit-test runner (.github/scripts/run-unit-tests.sh): that one runs
// tests/scripts, and a runner that started itself again crashed a machine once. A guard variable refuses re-entry.
// Exit code: 0 all suites passed, 1 a suite failed or timed out, 2 setup failed.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TP = join(ROOT, "tests", "test-port");
const args = new Set(process.argv.slice(2));
const FULL = args.has("--full") || process.env.PLUGIN_TESTS_FULL === "1";
const INSTALL = !args.has("--no-install");
const DEEP = args.has("--deep");
// Coverage via NODE_V8_COVERAGE reaches every child process, so the scripts that the suites start are measured.
// Not enabled on Windows: the include globs are untested there and the figures are the same code as on Linux.
const COVERAGE = !args.has("--no-coverage") && process.platform !== "win32";
const MIN = 60 * 1000;

if (process.env.PLUGIN_TESTS_RUNNER_ACTIVE === "1") { console.error("run-plugin-tests.mjs is already running (re-entry refused)"); process.exit(2); }
process.env.PLUGIN_TESTS_RUNNER_ACTIVE = "1";
if (process.cwd() !== ROOT) process.chdir(ROOT);

function killTree(child) {
  if (!child.pid) return;
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(-child.pid, "SIGKILL");
  } catch { /* already gone */ }
}
function run(cmd, cmdArgs, { cwd = ROOT, env = {}, timeoutMs }) {
  return new Promise((done) => {
    const child = spawn(cmd, cmdArgs, { cwd, env: { ...process.env, ...env }, stdio: "inherit", detached: process.platform !== "win32", shell: false });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; console.error(`TIMEOUT after ${Math.round(timeoutMs / MIN)} min: ${cmd} ${cmdArgs.join(" ")}`); killTree(child); }, timeoutMs);
    child.on("error", (e) => { clearTimeout(timer); console.error(`cannot start ${cmd}: ${e.message}`); done({ code: 127, timedOut }); });
    child.on("close", (code) => { clearTimeout(timer); killTree(child); done({ code, timedOut }); });
  });
}
const group = (title, fn) => { if (process.env.GITHUB_ACTIONS) console.log(`::group::${title}`); return fn().finally(() => { if (process.env.GITHUB_ACTIONS) console.log("::endgroup::"); }); };

const t0 = Date.now();
console.log(`plugin tests: ${FULL ? `FULL (light suites + Playwright suites of test-port, ${DEEP ? "deep" : "lean"} mutation passes)` : "light (no browser, no npm install)"}; coverage ${COVERAGE ? "on" : "off"}; ${process.platform}, Node ${process.versions.node}`);

if (FULL && INSTALL) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  if (!existsSync(join(TP, "node_modules", "@playwright", "test"))) {
    const r = await group("npm ci (tests/test-port)", () => run(npm, ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: TP, timeoutMs: 8 * MIN }));
    if (r.code !== 0) { console.error("npm ci failed in tests/test-port"); process.exit(2); }
  }
  // --with-deps installs the system libraries Chromium needs (apt, needs sudo): only on a Linux CI machine.
  const deps = process.env.CI && process.platform === "linux" ? ["--with-deps"] : [];
  const r = await group("playwright install chromium", () => run(process.execPath, [join(TP, "node_modules", "@playwright", "test", "cli.js"), "install", ...deps, "chromium"], { cwd: TP, timeoutMs: 10 * MIN }));
  if (r.code !== 0) { console.error("playwright install chromium failed"); process.exit(2); }
}

const nodeArgs = ["--test", `--test-timeout=${(FULL ? 100 : 10) * MIN}`];
if (COVERAGE) {
  nodeArgs.push("--experimental-test-coverage", "--test-coverage-include=plugins/test-port/scripts/**", "--test-coverage-include=plugins/casework/skills/casework/scripts/*.mjs");
}
nodeArgs.push("tests/plugin-suites.mjs");
const r = await run(process.execPath, nodeArgs, { env: { PLUGIN_TESTS_FULL: FULL ? "1" : "0", PLUGIN_TESTS_DEPTH: DEEP ? "deep" : "lean" }, timeoutMs: (FULL ? 60 : 12) * MIN });
const secs = Math.round((Date.now() - t0) / 1000);
console.log(`\nplugin tests ${r.code === 0 ? "PASSED" : "FAILED"}${r.timedOut ? " (timed out)" : ""} in ${secs}s (${FULL ? "full" : "light"} mode)`);
process.exit(r.code === 0 ? 0 : 1);
