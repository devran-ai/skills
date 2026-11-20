#!/usr/bin/env node
// M7 checks: detect-target on five existing projects, then migration into them (A and B), patches, the version floor.
// Usage: node existing.mjs --node-modules <dir with @playwright/test 1.65, typescript, playwright-bdd> [--floor]
//   --floor also installs @playwright/test 1.44.1 and TypeScript 5.4.5 from the npm registry into a temp project (compile
//   proof; no lockfile, scripts off). Local only: CI never passes it.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, symlinkSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWork } from "./fixtures/tmp.mjs";
import { workspace } from "./fixtures/workspace.mjs";
import { startMockMcp } from "./fixtures/mock-mcp.mjs";
import { startApp } from "./fixtures/app.mjs";
import { projects } from "./fixtures/existing-projects.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "..", "plugins", "test-port", "scripts", "t2p.mjs");
const nmArg = process.argv[process.argv.indexOf("--node-modules") + 1];
const nm = nmArg ? resolvePath(nmArg) : nmArg;
if (!nm || !existsSync(join(nm, "@playwright", "test")) || !existsSync(join(nm, "playwright-bdd"))) { console.error("usage: node existing.mjs --node-modules <dir with @playwright/test, typescript, playwright-bdd> [--floor]"); process.exit(2); }
const work = makeWork("t2p-m7-");
const TOKEN = "TEST-TOKEN-not-real";
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} [${Math.round(performance.now() / 1000)}s] ${name}${!ok && detail ? ` [${String(detail).slice(0, 700)}]` : ""}`); };
const exec = (cmd, args, cwd, env = {}) => new Promise((done) => { const c = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, shell: process.platform === "win32" && /^np[mx]$/.test(cmd) }); let o = "", so = ""; c.stdout.on("data", (d) => { o += d; so += d; }); c.stderr.on("data", (d) => (o += d)); c.on("close", (code) => { let json = null; const m = /\{[\s\S]*\}\s*$/.exec(so); if (m) { try { json = JSON.parse(m[0]); } catch { /* not json */ } } done({ code, out: o, json }); }); });
const t2p = (args, env = {}) => exec(process.execPath, [CLI, ...args], process.cwd(), { MCP_LOCAL_AUTH_TOKEN: TOKEN, ...env });
const pw = (dir, args, env = {}) => exec(process.execPath, [join(dir, "node_modules", "@playwright", "test", "cli.js"), ...args], dir, env);
const tsc = (dir, args) => exec(process.execPath, [join(dir, "node_modules", "typescript", "bin", "tsc"), ...args], dir);
const make = (name, copy = name) => { const dir = join(work, copy); for (const [rel, text] of Object.entries(projects[name])) { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), text); } return dir; };
const link = (dir) => symlinkSync(nm, join(dir, "node_modules"), process.platform === "win32" ? "junction" : "dir");
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");

const app = await startApp();
const mock = await startMockMcp({ ws: workspace({ appUrl: app.url }), token: TOKEN });
const snap = join(work, "snapshot");
let r = await t2p(["extract", "--snapshot", snap, "--url", mock.url, "--pace", "0"]);
check("extract the fixture workspace", r.code === 0, r.out);
const plan = (arch) => { const f = join(work, `plan-${arch}.json`); writeFileSync(f, JSON.stringify({ format: 1, architecture: arch, exclude: ["TCC"], decisions: [] })); return f; };

// 1. Detection on five projects.
const profiles = {};
for (const name of Object.keys(projects)) {
  const dir = make(name);
  r = await t2p(["detect-target", "--target", dir]);
  profiles[name] = JSON.parse(read(join(dir, "migration", "target-profile.json")) || "null");
  check(`detect-target ${name}: writes the profile with evidence`, r.code === 0 && profiles[name] && existsSync(join(dir, "migration", "target-profile.md")), r.out);
}
const F = (n, k) => profiles[n]?.findings?.[k];
check("modern: runner 1.65, testDir ./e2e, own fixture exporting test, page objects, CI, no conflict", F("modern", "runner")?.value?.version === "1.65.0" && F("modern", "testDir")?.value === "./e2e" && /src\/fixtures\.ts/.test(F("modern", "fixtures")?.value?.module ?? "") && F("modern", "fixtures")?.value?.exportsTest && F("modern", "pageObjects")?.value && F("modern", "ci")?.value?.length === 1 && profiles.modern.conflicts.length === 0 && profiles.modern.layout.srcRoot === "src/tosca" && profiles.modern.layout.testsRoot === "e2e/tosca", JSON.stringify(profiles.modern?.conflicts) + JSON.stringify(profiles.modern?.layout));
check("modern: every finding has evidence file:line where there is a value", ["runner", "testDir", "fixtures", "config"].every((k) => F("modern", k)?.evidence?.length && F("modern", k).evidence.every((e) => /\S/.test(e))), JSON.stringify(["runner", "testDir", "fixtures"].map((k) => F("modern", k)?.evidence)));
check("legacy: class-field locators with useDefineForClassFields is a conflict, with evidence", profiles.legacy.conflicts.some((c) => c.topic === "class-field locators" && c.evidence?.some((e) => /pages\/login-page\.ts:\d+/.test(e))), JSON.stringify(profiles.legacy.conflicts));
check("legacy: Node 20 is advice, not a conflict; testIdAttribute data-qa detected", profiles.legacy.advice.some((a) => a.topic === "node") && !profiles.legacy.conflicts.some((c) => c.topic === "node") && F("legacy", "testIdAttribute")?.value === "data-qa", JSON.stringify(profiles.legacy.advice));
check("old: below the floor 1.44 is a conflict", profiles.old.conflicts.some((c) => c.topic === "version" && /1\.40\.0/.test(c.issue)), JSON.stringify(profiles.old.conflicts));
check("monorepo: the Playwright package is found in packages/e2e", /packages\/e2e\/package\.json/.test(F("monorepo", "package")?.value ?? "") && F("monorepo", "testDir")?.value === "./specs", JSON.stringify(F("monorepo", "package")));
check("bdd: the existing BDD layer is detected", F("bdd", "bdd")?.value?.tool === "playwright-bdd" && F("bdd", "bdd")?.value?.features === 1, JSON.stringify(F("bdd", "bdd")));

// 2. Generation refuses an undetected existing project and a project below the floor.
const raw = make("modern", "modern-undetected");
r = await t2p(["generate", "--snapshot", snap, "--target", raw, "--plan", plan("A")]);
check("generate stops on an existing project that was not analysed", r.code === 1 && /detect-target/.test(r.out), r.out);
r = await t2p(["generate", "--snapshot", snap, "--target", join(work, "old"), "--plan", plan("A")]);
check("generate stops below the floor unless the version is accepted", r.code === 1 && /below the supported floor/.test(r.out), r.out);

// 3. Blueprint A into the modern project: files follow the project, patches are only written, then applied on yes.
for (const arch of ["A", "B"]) {
  const dir = make("modern", `modern-${arch}`);
  await t2p(["detect-target", "--target", dir]);
  link(dir);
  const ownBefore = { config: read(join(dir, "playwright.config.ts")), pkg: read(join(dir, "package.json")) };
  r = await t2p(["generate", "--snapshot", snap, "--target", dir, "--plan", plan(arch)]);
  const ex = r.json?.existingProject;
  check(`${arch}: generate into the existing project`, r.code === 0 && ex, r.out.slice(-1500));
  const rels = ex ? ex.patches.map((p) => p.file).sort().join(",") : "";
  check(`${arch}: the project's files are unchanged until yes; patches for config, package.json and .gitignore`, read(join(dir, "playwright.config.ts")) === ownBefore.config && read(join(dir, "package.json")) === ownBefore.pkg && rels === ".gitignore,package.json,playwright.config.ts" && existsSync(join(dir, "migration", "patches", "playwright.config.ts.diff")), rels);
  check(`${arch}: generated code under src/tosca and e2e/tosca; the fixture extends the project's own test`, existsSync(join(dir, "src", "tosca", "fixtures", "test.ts")) && /from '\.\.\/\.\.\/fixtures'/.test(read(join(dir, "src", "tosca", "fixtures", "test.ts"))) && (arch === "A" ? existsSync(join(dir, "e2e", "tosca", "tests")) || readFileSync(join(dir, "migration", "ledger.json"), "utf8").includes("e2e/tosca/") : existsSync(join(dir, "e2e", "tosca", "features"))), read(join(dir, "src", "tosca", "fixtures", "test.ts")).slice(0, 400));
  r = await t2p(["apply-patches", "--target", dir]);
  check(`${arch}: apply-patches applies all three`, r.json?.applied?.length === 3 && !r.json.refused.length, r.out);
  const ts = await tsc(dir, ["--noEmit", "-p", "tsconfig.tosca.json"]);
  const own = await tsc(dir, ["--noEmit", "-p", "tsconfig.json"]);
  check(`${arch}: the migrated code type-checks (tsconfig.tosca.json), and so does the project's own tsconfig`, ts.code === 0 && own.code === 0, ts.out + own.out);
  if (arch === "B") await exec(process.execPath, [join(dir, "node_modules", "playwright-bdd", "dist", "cli", "index.js")], dir);
  const list = await pw(dir, ["test", "--list", "--reporter=list"]);
  const ownLines = list.out.split("\n").filter((l) => /\[chromium\]/.test(l));
  const toscaLines = list.out.split("\n").filter((l) => /\[tosca-/.test(l));
  check(`${arch}: the project's own test runs only in its project, the migrated tests only in tosca- projects`, ownLines.length === 1 && /smoke\.spec\.ts/.test(ownLines[0]) && toscaLines.length >= 4 && !toscaLines.some((l) => /smoke\.spec/.test(l)) && !ownLines.some((l) => /tosca/.test(l)), list.out.slice(-1500));
  r = await t2p(["verify", "--target", dir, "--run", "--mutate-checks", "risk"], { T2P_SECRET_PASSWORD: "s3cret-demo" });
  writeFileSync(join(work, `verify-${arch}.log`), `${r.code}\n${JSON.stringify(r.json?.mutationChecks ?? null)}\n${r.out}`);
  check(`${arch}: verify runs only the migrated projects: typecheck, recount, run and mutation hold`, r.json?.typecheck === true && r.json?.checkMismatches?.length === 0 && r.json?.migrated?.failed?.length === 0 && r.json?.migrated?.passed >= 4 && r.json?.mutationChecks?.survived === 0 && r.json?.mutationChecks?.killed >= 4, r.out.slice(-1500));
  const mine = await pw(dir, ["test", "--project=chromium", "--reporter=list"]);
  check(`${arch}: the project's own test still passes in its own project`, mine.code === 0 && /1 passed/.test(mine.out), mine.out.slice(-600));
  // A patch is never applied over a file that changed since it was made.
  if (arch === "A") {
    const again = make("modern", "modern-A-changed");
    await t2p(["detect-target", "--target", again]);
    await t2p(["generate", "--snapshot", snap, "--target", again, "--plan", plan("A")]);
    appendFileSync(join(again, "playwright.config.ts"), "// a team edit\n");
    r = await t2p(["apply-patches", "--target", again]);
    check("apply-patches refuses a file that changed since the patch was made", r.json?.refused?.some((x) => /playwright\.config\.ts/.test(x)) && !r.json.applied.includes("playwright.config.ts"), r.out);
  }
}

// 3b. rc8 (S10, S11, S15): the Pega layer in an existing project.
{
  const dir = make("modern", "modern-pega");
  await t2p(["detect-target", "--target", dir]);
  link(dir);
  r = await t2p(["generate", "--snapshot", snap, "--target", dir, "--plan", plan("A"), "--platform", "pega-constellation"]);
  await t2p(["apply-patches", "--target", dir]);
  const projectsTs = read(join(dir, "src", "tosca", "projects.tosca.ts"));
  check("pega existing: environment and contract under src/tosca/config; migrated projects capped at the smallest pool", r.code === 0 && existsSync(join(dir, "src", "tosca", "config", "environments")) && !existsSync(join(dir, "config")) && /tryLoadEnvironment/.test(projectsTs) && /workers/.test(projectsTs), r.out.slice(-800) + projectsTs.slice(0, 600));
  const own = await pw(dir, ["test", "--project=chromium", "--reporter=list"], { TEST_ENV: "" });
  check("pega existing: the project's own test runs without TEST_ENV after the patches", own.code === 0 && /1 passed/.test(own.out), own.out.slice(-800));
  const ts = await tsc(dir, ["--noEmit", "-p", "tsconfig.tosca.json"]);
  check("pega existing: the migrated Pega layer type-checks in the existing project", ts.code === 0, ts.out);
}

// 4. The floor: Playwright 1.44.1 with TypeScript 5.4.5 (CommonJS, NodeNext) compiles the migrated code.
if (process.argv.includes("--floor")) {
  const dir = make("legacy", "legacy-floor");
  const inst = await exec("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts"], dir);
  check("floor: npm install @playwright/test 1.44.1 and TypeScript 5.4.5", inst.code === 0, inst.out.slice(-500));
  await t2p(["detect-target", "--target", dir]);
  r = await t2p(["generate", "--snapshot", snap, "--target", dir, "--plan", plan("A")]);
  check("floor: generate into the 1.44.1 project, with the NodeNext note", r.code === 0 && r.json?.existingProject?.notes?.some((n) => /class-field|NodeNext|Node16/i.test(n)), r.out.slice(-1200));
  r = await t2p(["apply-patches", "--target", dir]);
  const ts = await tsc(dir, ["--noEmit", "-p", "tsconfig.tosca.json"]);
  check("floor: the migrated code compiles against @playwright/test 1.44.1 types with TypeScript 5.4.5", ts.code === 0, ts.out);
  const list = await pw(dir, ["test", "--list", "--reporter=list"]);
  check("floor: Playwright 1.44.1 lists the migrated tests (CommonJS project) and the project's own test", list.code === 0 && /\[tosca-/.test(list.out) && /login\.spec\.ts/.test(list.out), list.out.slice(-1200));
}

mock.server.close(); app.server.close();
console.log(`\nwork dir: ${work}\n${results.filter(Boolean).length} passed, ${results.filter((x) => !x).length} failed`);
process.exit(results.every(Boolean) ? 0 : 1);
