#!/usr/bin/env node
// Account pools and CI shards end to end, on the Pega layer as shipped (templates/pega) against a local fake Pega
// (fixtures/fake-pega.mjs): parallel workers sign in with different accounts at the same time; two CI shards take
// separate slices of the pool; too many shards or a shared account fail with a clear cause. Installs nothing.
// Usage: node pool.mjs --node-modules <dir with @playwright/test>
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWork } from "./fixtures/tmp.mjs";
import { startFakePega } from "./fixtures/fake-pega.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = join(HERE, "..", "..", "plugins", "test-port", "templates", "pega");
const nmArg = process.argv[process.argv.indexOf("--node-modules") + 1];
const nm = nmArg ? resolve(nmArg) : nmArg;
if (!nm || !existsSync(join(nm, "@playwright", "test"))) { console.error("usage: node pool.mjs --node-modules <dir with @playwright/test>"); process.exit(2); }
const work = makeWork("t2p-pool-");
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} [${Math.round(performance.now() / 1000)}s] ${name}${!ok && detail ? ` [${String(detail).slice(0, 600)}]` : ""}`); };

// Test-only accounts of the fake server (not real credentials).
const accounts = [1, 2, 3, 4].map((i) => ({ user: `officer${i}`, password: `fake-pass-${i}`, label: `Officer ${i}` }));
const fake = await startFakePega({ accounts });

const project = (name, pool) => {
  const dir = join(work, name);
  cpSync(TEMPLATE, dir, { recursive: true });
  symlinkSync(nm, join(dir, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  writeFileSync(join(dir, "config", "environments", "pool.json"), JSON.stringify({
    name: "pool", origin: fake.url,
    paths: { login: "/prweb/", portal: "/prweb/app/demo", ping: "/prweb/PRRestService/monitor/pingservice/ping" },
    gate: { intervalSeconds: 1, boundSeconds: 10 },
    browser: { locale: "en-US", timezoneId: "Europe/Amsterdam" },
    session: "login-per-test",
    personas: { Officer: pool.map((i) => ({ userVariable: `POOL_USER_${i}`, passwordVariable: `POOL_PASSWORD_${i}`, label: `Officer ${i}` })) },
  }, null, 2));
  mkdirSync(join(dir, "tests", "pool"), { recursive: true });
  // Two files with two tests each: with two workers, two tests always run at the same time. The gate setup test adds one.
  const spec = (n) => `import { expect, test } from '../../src/fixtures/test';
import { expectSignedInAs } from '../../src/pega/portal';
for (const k of [1, 2]) {
  test('pool ${n}.' + k, async ({ as }, testInfo) => {
    const page = await as('Officer');
    // Stay signed in while the other worker signs in, then prove this session is still this worker's own.
    await page.waitForTimeout(1500);
    await page.reload();
    await expectSignedInAs(page, await page.getByRole('button', { name: /^Account - / }).getAttribute('aria-label').then((l) => String(l).replace('Account - ', '')));
    expect(testInfo.parallelIndex).toBeGreaterThanOrEqual(0);
  });
}
`;
  writeFileSync(join(dir, "tests", "pool", "a.spec.ts"), spec("a"));
  writeFileSync(join(dir, "tests", "pool", "b.spec.ts"), spec("b"));
  return dir;
};
const envVars = Object.fromEntries(accounts.flatMap((a, i) => [[`POOL_USER_${i + 1}`, a.user], [`POOL_PASSWORD_${i + 1}`, a.password]]));
const run = (dir, env) => new Promise((done) => {
  const c = spawn(process.execPath, [join(dir, "node_modules", "@playwright", "test", "cli.js"), "test", "--project=chromium", "tests/pool", "--reporter=list"], { cwd: dir, env: { ...process.env, ...envVars, TEST_ENV: "pool", ...env } });
  let out = "";
  c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d));
  c.on("close", (code) => done({ code, out }));
});
const since = (t0) => fake.log.filter((e) => e.t >= t0);
const overlaps = (events) => { // logins whose sessions were alive at the same time, per user pair
  const logins = events.filter((e) => e.event === "login");
  return logins.some((a, i) => logins.some((b, j) => j > i && a.user !== b.user && Math.abs(a.t - b.t) < 1500));
};

// 1. Two workers, a pool of two: two accounts at the same time, no session ended.
let dir = project("two-workers", [1, 2]);
let t0 = Date.now();
let r = await run(dir, { WORKERS: "2" });
let ev = since(t0);
check("two workers, pool of two: all 4 tests pass", r.code === 0 && /5 passed/.test(r.out), r.out.slice(-800));
check("two workers use two different accounts, signed in at the same time", new Set(ev.filter((e) => e.event === "login").map((e) => e.user)).size === 2 && overlaps(ev), JSON.stringify(ev));
check("no session was ended by another worker", !ev.some((e) => e.event === "portal-denied"), JSON.stringify(ev));

// 2. Workers above the pool are capped by the config: WORKERS=4 with a pool of two runs two at a time.
t0 = Date.now();
r = await run(dir, { WORKERS: "4" });
ev = since(t0);
check("WORKERS=4 with a pool of two: capped at two workers, all pass", r.code === 0 && /using 2 workers/.test(r.out) && /5 passed/.test(r.out), r.out.slice(-800));

// 3. Two CI shards at the same time on a pool of four: separate slices (accounts 1-2 and 3-4).
// Each shard in its own copy of the project, as on two CI agents (one output folder per run).
dir = project("shard-1", [1, 2, 3, 4]);
const dir2 = project("shard-2", [1, 2, 3, 4]);
t0 = Date.now();
const [s1, s2] = await Promise.all([run(dir, { WORKERS: "2", T2P_SHARD: "1/2" }), run(dir2, { WORKERS: "2", T2P_SHARD: "2/2" })]);
ev = since(t0);
const users = new Set(ev.filter((e) => e.event === "login").map((e) => e.user));
check("shard 1/2 and 2/2 at the same time: all tests pass in both", s1.code === 0 && s2.code === 0 && /5 passed/.test(s1.out) && /5 passed/.test(s2.out), s1.out.slice(-400) + s2.out.slice(-400));
check("the two shards use all four accounts, none twice at once", users.size === 4 && !ev.some((e) => e.event === "portal-denied"), JSON.stringify([...users]) + JSON.stringify(ev.filter((e) => e.event !== "login" && e.event !== "portal")));

// 4. More shards than accounts: stopped before any login, with the cause.
t0 = Date.now();
r = await run(dir, { WORKERS: "1", T2P_SHARD: "1/5" });
check("5 shards on a pool of four: stopped with a clear cause, no login", r.code !== 0 && /5 CI shards need at least 5 accounts per persona/.test(r.out) && !since(t0).some((e) => e.event === "login"), r.out.slice(-800));

// 5. A shared account (both pool entries hold the same user name): stopped before any login, since the second login
// would end the first session (one Pega requestor per operator).
const shared = project("shared", [1, 1]);
t0 = Date.now();
r = await run(shared, { WORKERS: "2" });
ev = since(t0);
check("a shared account is stopped before any login, with the cause", r.code !== 0 && /have the same user name/.test(r.out) && !ev.some((e) => e.event === "login"), r.out.slice(-600) + JSON.stringify(ev));

fake.server.close();
console.log(`\nwork dir: ${work}`);
const failed = results.filter((x) => !x).length;
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
