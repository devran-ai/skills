#!/usr/bin/env node
// Offline end-to-end check of test-port: mock Tosca MCP + local app -> extract (with an
// interruption and resume) -> generate -> tsc -> list -> real run -> mutation check -> fault run ->
// source update with a user-edited file -> idempotent re-run. Uses an existing Playwright install
// (--node-modules) through a symlink; installs nothing.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync, appendFileSync, renameSync, cpSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWork } from "./fixtures/tmp.mjs";
import { workspace } from "./fixtures/workspace.mjs";
import { startMockMcp } from "./fixtures/mock-mcp.mjs";
import { startApp } from "./fixtures/app.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "..", "plugins", "test-port", "scripts", "t2p.mjs");
const nmArg = process.argv[process.argv.indexOf("--node-modules") + 1];
const nm = nmArg ? resolvePath(nmArg) : nmArg;
if (!nm || !existsSync(join(nm, "@playwright", "test"))) { console.error("usage: node e2e.mjs --node-modules <dir with @playwright/test and typescript>"); process.exit(2); }
const work = makeWork("t2p-e2e-");
const TOKEN = "TEST-TOKEN-not-real";
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} [${Math.round(performance.now() / 1000)}s] ${name}${!ok && detail ? ` [${String(detail).slice(0, 400)}]` : ""}`); };
// Async child process: the mock MCP server and the app live in this process and must keep answering.
const t2p = (args, env = {}) => new Promise((done) => {
  const c = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, MCP_LOCAL_AUTH_TOKEN: TOKEN, T2P_SECRET_PASSWORD: "s3cret-demo", ...env } });
  let stdout = "", stderr = "";
  c.stdout.on("data", (d) => (stdout += d));
  c.stderr.on("data", (d) => (stderr += d));
  c.on("close", (code) => {
    let json = null;
    const m = /\{[\s\S]*\}\s*$/.exec(stdout);
    if (m) { try { json = JSON.parse(m[0]); } catch { /* not json */ } }
    done({ code, out: stdout + stderr, json });
  });
});

const app = await startApp();
const port = Number(new URL(app.url).port);
let ws = workspace({ appUrl: app.url });

// 1. Interrupted extraction, then resume.
let mock = await startMockMcp({ ws, token: TOKEN, failAfter: 15 });
const snap1 = join(work, "snap1");
let r = await t2p(["extract", "--snapshot", snap1, "--url", mock.url, "--pace", "0"]);
check("interrupted extraction stops with an error", r.code !== 0, r.out);
mock.server.close();
mock = await startMockMcp({ ws, token: TOKEN });
r = await t2p(["extract", "--snapshot", snap1, "--url", mock.url, "--pace", "0"]);
check("extraction resumes and completes", r.code === 0 && r.json?.consistent === true, r.out);
const snap2 = join(work, "snap2");
const r2 = await t2p(["extract", "--snapshot", snap2, "--url", mock.url, "--pace", "0"]);
check("resumed snapshot equals a fresh one", r2.json?.contentHash && r2.json.contentHash === r.json?.contentHash, `${r.json?.contentHash} vs ${r2.json?.contentHash}`);
const snapText = readFileSync(join(snap1, "tcps.json"), "utf8") + readFileSync(join(snap1, "objects", "V1.json"), "utf8");
check("no secret value written to the snapshot", !snapText.includes("s3cret-demo"));
check("token never printed", !r.out.includes(TOKEN) && !r2.out.includes(TOKEN));
r = await t2p(["extract", "--snapshot", join(work, "snapX"), "--url", mock.url], { MCP_LOCAL_AUTH_TOKEN: "" });
check("missing token is reported, not guessed", r.code === 1 && /MCP_LOCAL_AUTH_TOKEN/.test(r.out));

// 1b. Doctor and inventory (M0).
const mockPort = new URL(mock.url).port;
r = await t2p(["doctor", "--json"], { T2P_MCP_URL: "", T2P_PROBE_PORTS: mockPort });
check("doctor: finds Commander's MCP on a non-default port and takes route R1", /R1/.test(r.json?.route ?? "") && r.json?.commander?.probes?.some((p) => p.mcp && p.auth === "accepted" && p.workspace) && !r.out.includes(TOKEN), r.out);
r = await t2p(["doctor", "--json"], { T2P_MCP_URL: "", T2P_PROBE_PORTS: mockPort, MCP_LOCAL_AUTH_TOKEN: "wrong-token" });
check("doctor: a rejected token gives a step-by-step action, never the value", r.json?.commander?.probes?.some((p) => p.auth === "rejected") && r.json?.actions?.some((a) => /token/.test(a)) && !r.out.includes("wrong-token"), r.out);
r = await t2p(["extract", "--snapshot", join(work, "snapPort"), "--pace", "0"], { T2P_MCP_URL: "", T2P_PROBE_PORTS: mockPort });
check("extract without --url uses the detected port", r.code === 0 && r.json?.consistent === true, r.out);
r = await t2p(["inventory", "--snapshot", snap1, "--out", join(work, "inv")]);
const inv = existsSync(join(work, "inv", "inventory.json")) ? JSON.parse(readFileSync(join(work, "inv", "inventory.json"), "utf8")) : null;
check("inventory: counts TestCases by state and measures unresolved items with the generator", inv && inv.testcases.total === 6 && inv.testcases.manual === 1 && inv.generatorToday.testsWithUnresolved === 1 && inv.coverage.some((c) => c.construct === "condition:step/value" && c.unresolvedToday >= 1), JSON.stringify(inv?.testcases) + JSON.stringify(inv?.generatorToday));
check("inventory: failure settings and object types are read; no secret in the output", inv && Object.keys(inv.failureSettings).includes("OnVerificationFailure") && typeof inv.context === "object" && !readFileSync(join(work, "inv", "inventory.md"), "utf8").includes("s3cret-demo"), JSON.stringify(inv?.failureSettings));

// 1c. Analyse (M2): design signals, decision per TestCase, blueprints; Pega facts optional.
const facts = join(work, "pega-facts.json");
writeFileSync(facts, JSON.stringify({ format: 1, source: "test", application: { constellation: true }, caseTypes: [{ name: "Loan Application" }], dxApiV2: { reachable: true }, personas: [], decisionRules: [{ type: "Decision Table", name: "LoanStatus" }], calculatedProperties: ["Status"] }));
r = await t2p(["analyse", "--snapshot", snap1, "--pega-facts", facts, "--out", join(work, "analysis")]);
const arch = existsSync(join(work, "analysis", "architecture.json")) ? JSON.parse(readFileSync(join(work, "analysis", "architecture.json"), "utf8")) : null;
check("analyse: decisions for every TestCase, platform from the Pega facts, blueprints filled", arch && arch.decisions.length === 6 && arch.platform.source === "pega plugin" && ["A.md", "B.md"].every((f) => existsSync(join(work, "analysis", "blueprints", f)) && !/\{\{\w+\}\}/.test(readFileSync(join(work, "analysis", "blueprints", f), "utf8"))), r.out);
check("analyse: a manual TestCase is Keep, template rows become a data module signal", arch?.decisions.some((d) => d.decision === "Keep" && /manual/.test(d.reason)) && arch?.signals.some((s) => s.signal === "template rows"), JSON.stringify(arch?.decisions?.map((d) => d.decision)));

// 2. Generate.
const target = join(work, "target");
r = await t2p(["generate", "--snapshot", snap1, "--target", target, "--playwright-version", "1.64.1"]);
check("generate", r.code === 0, r.out);
symlinkSync(nm, join(target, "node_modules"), process.platform === "win32" ? "junction" : "dir");
const ledger = () => JSON.parse(readFileSync(join(target, "migration", "ledger.json"), "utf8"));
let L = ledger();
const keys = Object.keys(L.tests);
check("every TestCase is in the ledger once (6 = TC1, 3 rows, manual, conditional)", keys.length === 6, keys.join(", "));
check("manual TestCase recorded as not migrated", Object.values(L.tests).some((t) => t.status === "not-migrated:manual"));
check("conditional step is unresolved on that test only", Object.values(L.tests).filter((t) => t.status === "generated:unresolved").length === 1);
const tc1 = Object.values(L.tests).find((t) => t.name === "Apply for a loan - approved");
check("TC1 keeps all Tosca checks (WaitOn in block + 4 verifies)", tc1.toscaChecks === 5 && tc1.generatedChecks === 5, JSON.stringify(tc1));
const rowsSpec = readFileSync(join(target, Object.values(L.tests).find((t) => t.name.startsWith("TC002.01")).file), "utf8");
check("template rows become one parametrised test with 3 rows", /const rows = /.test(rowsSpec) && (rowsSpec.match(/"name": "TC002/g) || []).length === 3);
const tc1Spec = readFileSync(join(target, tc1.file), "utf8");
check("TC1 runs in both ExecutionList configurations", /@cfg-regression-lab/.test(tc1Spec) && /@cfg-smoke-lab/.test(tc1Spec));
check("no credentials in generated code", !/s3cret-demo/.test(readFileSync(join(target, "t2p", "configurations.ts"), "utf8") + tc1Spec));
check("disabled step not executed", /disabled in Tosca: Old check/.test(tc1Spec) && !/"Pending"/.test(tc1Spec));

// 3. Verify: tsc, list, run, mutation.
r = await t2p(["verify", "--target", target, "--run", "--mutate", "2"]);
const v = r.json;
check("type-check passes", v?.typecheck === true, r.out);
check("tests are discovered (TC1 x2 configurations, 3 rows, 1 unresolved)", v?.listed === 6, r.out);
check("no static fake-success findings", v?.staticFindings === 0, r.out);
check("no check-count mismatches", v?.checkMismatches?.length === 0, JSON.stringify(v?.checkMismatches));
L = ledger();
const runOf = (name) => Object.values(L.tests).find((t) => t.name.startsWith(name))?.gates?.run?.results ?? [];
check("TC1 passed in both configurations", runOf("Apply for a loan").length === 2 && runOf("Apply for a loan").every((x) => x.status === "passed"), JSON.stringify(runOf("Apply for a loan")));
check("all three data rows passed", ["TC002.01", "TC002.02", "TC002.03"].every((n) => runOf(n).length === 1 && runOf(n)[0].status === "passed"), JSON.stringify(["TC002.01", "TC002.02", "TC002.03"].map(runOf)));
check("unresolved test fails visibly", runOf("Apply with conditional").every((x) => x.status === "failed") && runOf("Apply with conditional").length > 0);
check("mutation check: a broken assertion makes the test fail", v?.mutations?.length >= 1 && v.mutations.every((m) => m.ok === true), JSON.stringify(v?.mutations));

// 4. Fault run: the app now shows a wrong status text.
app.server.close();
const faulty = await startApp({ port, fault: true });
r = await t2p(["verify", "--target", target, "--run"]);
L = ledger();
check("fault: approved paths fail, the rejected row still passes", runOf("Apply for a loan").every((x) => x.status === "failed") && runOf("TC002.02")[0]?.status === "failed" && runOf("TC002.01")[0]?.status === "passed", JSON.stringify(["Apply for a loan", "TC002.01", "TC002.02"].map(runOf)));
// 4b. Tosca verdicts for the same (faulty) build: an older all-pass session and the latest run.
const logs = ws.objects;
const addLog = (id, type, name, parent, attributes = {}) => {
  logs[id] = { id, type, name, parent, children: [], references: {}, attributes, nodePath: `${logs[parent].nodePath}/${name}` };
  logs[parent].children.push(id);
};
addLog("AL", "ExecutionLog", "ActualLog", "EL1");
const old = { ExecutionSessionId: "S-OLD", StartTime: "11/1/2026 9:00:00 AM" };
const now = { ExecutionSessionId: "S-NEW", StartTime: "11/9/2026 11:00:00 PM" };
addLog("L1", "ExecutionTestCaseLog", "Apply for a loan - approved", "AL", { ...old, Result: "Passed" });
addLog("L2", "ExecutionTestCaseLog", "TC002.02", "AL", { ...old, Result: "Passed" });
addLog("L3", "ExecutionTestCaseLog", "Apply for a loan - approved", "AL", { ...now, Result: "Failed" });
addLog("L3S", "ExecutionTestStepLog", "Check status", "L3", { Result: "Failed", Value: "s3cret-demo" });
addLog("L4", "ExecutionTestCaseLog", "TC002.01", "AL", { ...now, Result: "Passed" });
addLog("L5", "ExecutionTestCaseLog", "TC002.02", "AL", { ...now, Result: "Passed" });
r = await t2p(["results", "--target", target, "--list", "EL1", "--url", mock.url, "--pace", "0"]);
const resText = existsSync(join(target, "migration", "tosca-results.json")) ? readFileSync(join(target, "migration", "tosca-results.json"), "utf8") : "";
check("results: Tosca verdicts read, step values never read", r.code === 0 && /S-NEW/.test(resText) && !resText.includes("s3cret-demo") && !r.out.includes(TOKEN), r.out);
r = await t2p(["compare", "--target", target]);
L = ledger();
const tg = (n) => Object.values(L.tests).find((t) => t.name === n)?.gates?.tosca;
check("compare: latest Tosca run only; same and different verdicts found", r.json?.same === 2 && r.json?.different === 1 && tg("Apply for a loan - approved")?.match === "same" && tg("TC002.02")?.match === "different" && /Check status/.test(readFileSync(join(target, "migration", "equivalence.md"), "utf8")), r.out);
faulty.server.close();
const healthy = await startApp({ port });

// 5. Source update + user edit preservation + idempotence.
const pageFile = join(target, "pages", "ApplyPagePage.ts");
appendFileSync(pageFile, "// my own change\n");
mock.server.close();
ws = workspace({ appUrl: `http://127.0.0.1:${port}`, ages: [17, 18, 31] });
mock = await startMockMcp({ ws, token: TOKEN });
const snap3 = join(work, "snap3");
r = await t2p(["extract", "--snapshot", snap3, "--url", mock.url, "--pace", "0"]);
check("update: the changed source is extracted completely", r.code === 0 && r.json?.consistent === true, r.out);
r = await t2p(["generate", "--snapshot", snap3, "--target", target, "--playwright-version", "1.64.1"]);
check("update: one changed source test detected", r.json?.changedSources === 1, r.out);
check("update: user-edited file kept, new version beside it", r.json?.keptUserVersion?.includes("pages/ApplyPagePage.ts") && existsSync(`${pageFile}.t2p-new`) && readFileSync(pageFile, "utf8").includes("my own change"), r.out);
L = ledger();
check("update: no duplicate tests", Object.keys(L.tests).length === 6);
r = await t2p(["generate", "--snapshot", snap3, "--target", target, "--playwright-version", "1.64.1"]);
check("re-run with the same source writes nothing new", r.json?.newFiles === 0 && r.json?.updated === 0, r.out);
r = await t2p(["report", "--target", target]);
check("report is written", existsSync(join(target, "migration", "report.md")) && /Migrated: type-checks/.test(r.out));
writeFileSync(join(work, "report.txt"), r.out);

// 6. Layered layout (0.3.0): screens with constructor locators, flows, data module, one spec per area; same gates + stability.
const target2 = join(work, "layered");
r = await t2p(["generate", "--layout", "layered", "--snapshot", snap3, "--target", target2, "--playwright-version", "1.64.1"]);
const genOut = r.json;
check("layered: generate", r.code === 0, r.out);
symlinkSync(nm, join(target2, "node_modules"), process.platform === "win32" ? "junction" : "dir");
const specFiles = readdirSync(join(target2, "tests"), { recursive: true }).map(String).filter((f) => f.endsWith(".spec.ts"));
check("layered: screens, flows, one data module, area specs without Tosca folder paths", existsSync(join(target2, "src", "screens")) && existsSync(join(target2, "src", "flows")) && readdirSync(join(target2, "src", "data")).length === 1 && specFiles.length > 0 && !specFiles.some((f) => /Loan-application|Loan Project/.test(f)) && /constructor\(readonly page: Page/.test(readFileSync(join(target2, "src", "screens", readdirSync(join(target2, "src", "screens"))[0]), "utf8")), specFiles.join(", "));
r = await t2p(["verify", "--target", target2, "--run", "--mutate", "2", "--stability", "2"]);
const lastVerifyCode = r.code;
const v2 = r.json;
const L2 = JSON.parse(readFileSync(join(target2, "migration", "ledger.json"), "utf8"));
const passing = Object.values(L2.tests).filter((t) => t.gates?.run?.results?.length && t.gates.run.results.every((x) => x.status === "passed"));
check("layered: type-check, discovery, recount and mutation hold", v2?.typecheck === true && v2?.listed === 6 && v2?.checkMismatches?.length === 0 && v2?.mutations?.length >= 1 && v2.mutations.every((m) => m.ok === true), r.out);
check("layered: stability (L4) - every passing test passes again in 2 repetitions", passing.length >= 4 && passing.every((t) => t.gates.stability?.passed === true && t.gates.stability.runs >= 2), JSON.stringify(passing.map((t) => [t.name, t.gates.stability])));

// 7. M4: L3 per check (every check mutated once) and the proof-level report.
r = await t2p(["verify", "--target", target2, "--mutate-checks", "all"]);
const L3 = JSON.parse(readFileSync(join(target2, "migration", "ledger.json"), "utf8"));
const mc = Object.values(L3.tests).filter((t) => t.gates?.mutationChecks);
check("L3: every check of every passing test mutated once, every mutant killed", mc.length >= 4 && mc.every((t) => t.gates.mutationChecks.mutated === t.gates.mutationChecks.total && t.gates.mutationChecks.killed === t.gates.mutationChecks.mutated && t.gates.mutationChecks.total >= 1), JSON.stringify(mc.map((t) => [t.name, t.gates.mutationChecks.total, t.gates.mutationChecks.mutated, t.gates.mutationChecks.killed, t.gates.mutationChecks.survived])));
// M9 review H1/M3: a flow check the test never runs is reported as "not run by this test" (the reachability probe),
// and a mutant left behind by a stopped run is restored by the next verify (journal outside the project).
{
  const target5 = join(work, "layered-probe");
  cpSync(target2, target5, { recursive: true, filter: (s) => !/[\\/](node_modules|test-results|playwright-report)$/.test(s) });
  symlinkSync(nm, join(target5, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  const flowsDir = join(target5, "src", "flows");
  const flowFiles = readdirSync(flowsDir).filter((f) => f.endsWith(".ts"));
  // The first flow with a check: wrap that check in a branch that is never taken (a Tosca If whose condition is false).
  const fwith = flowFiles.find((f) => /\n\s*await expect\(/.test(readFileSync(join(flowsDir, f), "utf8")));
  const fsrc = fwith ? readFileSync(join(flowsDir, fwith), "utf8") : "";
  const mm = /\n(\s*)(await expect\([^;]+;)/.exec(fsrc);
  if (fwith && mm) writeFileSync(join(flowsDir, fwith), fsrc.replace(mm[0], `\n${mm[1]}if (Date.now() < 0) { ${mm[2]} }`));
  // LTS: mutation needs a passing run on the same code (the flow was just edited), so --run comes with it.
  r = await t2p(["verify", "--target", target5, "--run", "--mutate-checks", "all"]);
  const L5 = JSON.parse(readFileSync(join(target5, "migration", "ledger.json"), "utf8"));
  const nr = Object.values(L5.tests).flatMap((t) => t.gates?.mutationChecks?.notReached ?? []);
  check("probe: a flow check in a branch the test does not take is shown as not run by this test, not as survived", !!fwith && !!mm && nr.some((x) => x.flow.endsWith(fwith)) && !Object.values(L5.tests).some((t) => (t.gates?.mutationChecks?.survived ?? []).some((s) => s.statement.includes(mm[2].slice(6, 46)))), JSON.stringify({ fwith, nr, out: r.out.slice(-300) }));
  // A stopped run: a mutant left in a flow file and its journal entry. The next verify restores the original first.
  const victim = join(flowsDir, flowFiles[0]);
  const original = readFileSync(victim, "utf8");
  const gdir = join(tmpdir(), `t2p-mutation-${createHash("sha1").update(resolvePath(target5)).digest("hex").slice(0, 12)}`);
  mkdirSync(gdir, { recursive: true });
  writeFileSync(join(gdir, "journal.json"), JSON.stringify([{ path: victim, original }]));
  writeFileSync(victim, original + "\n// __t2p_mutant__ left by a stopped run\n");
  r = await t2p(["verify", "--target", target5, "--mutate-checks", "risk"]);
  check("recovery: a mutant left by a stopped run is restored by the next verify", readFileSync(victim, "utf8") === original && JSON.parse(readFileSync(join(gdir, "journal.json"), "utf8")).length === 0, r.out.slice(-300));
  // A mutant spec copy left behind (a file the run created) is removed before the type-check and the list, so it is
  // never listed or run as a test (found on a lab: a stopped background job left credit-review.t2p-mutant.spec.ts).
  const before = (await t2p(["verify", "--target", target5])).json?.listed;
  const specDir = join(target5, "tests");
  const specRel = readdirSync(specDir, { recursive: true }).find((f) => String(f).endsWith(".spec.ts"));
  const leftover = join(specDir, String(specRel).replace(/\.spec\.ts$/, ".t2p-mutant.spec.ts"));
  writeFileSync(leftover, readFileSync(join(specDir, String(specRel)), "utf8").replace(/test\("/g, 'test("left-over mutant '));
  writeFileSync(join(gdir, "journal.json"), JSON.stringify([{ path: leftover, original: null }]));
  r = await t2p(["verify", "--target", target5]);
  const after = r.json?.listed;
  check("recovery: a left-over mutant spec is removed before the list, never listed or run", !existsSync(leftover) && before > 0 && after === before && !r.out.includes("left-over mutant"), JSON.stringify({ before, after, exists: existsSync(leftover) }));
}
r = await t2p(["report", "--target", target2]);
check("report: proof-level table with closed/open counts and actionable review notes", /## Proof levels/.test(r.out) && /Closed \(no further proof needed\): \d+ of \d+\. Open: \d+/.test(r.out) && (!/## To review/.test(r.out) || /\| What to do \| Blocks closing \|/.test(r.out)), r.out.slice(0, 600));
// rc2: verify exits 1 when a run fails (the layered fixture has a test that fails on purpose).
check("verify exits 1 (not 3) when a run really fails", lastVerifyCode === 1, String(lastVerifyCode));
// rc2: plan applied - .env.example lists the variables; generate prints the scope reconciliation.
check("generate: .env.example and scope reconciliation", existsSync(join(target2, ".env.example")) && genOut?.scope?.inScope === 6 && genOut.scope.generated >= 4, JSON.stringify(genOut?.scope));

// 8. M5: Blueprint B (Gherkin on A, playwright-bdd) on the same snapshot: L1-L3 and the failed Tosca step (L6).
const target3 = join(work, "bdd");
r = await t2p(["generate", "--layout", "bdd", "--snapshot", snap3, "--target", target3, "--playwright-version", "1.64.1"]);
check("bdd: generate", r.code === 0, r.out);
symlinkSync(nm, join(target3, "node_modules"), process.platform === "win32" ? "junction" : "dir");
const features = readdirSync(join(target3, "features"), { recursive: true }).map(String).filter((f) => f.endsWith(".feature"));
const featureText = features.map((f) => readFileSync(join(target3, "features", f), "utf8")).join("\n");
check("bdd: features, step definitions and business flows; no specs for migrated tests", features.length > 0 && existsSync(join(target3, "steps")) && existsSync(join(target3, "src", "fixtures", "bdd.ts")) && (!existsSync(join(target3, "tests")) || !readdirSync(join(target3, "tests"), { recursive: true }).map(String).some((f) => /\.spec\.ts$/.test(f) && !/^(framework|contract|setup)/.test(f))), features.join(", "));
check("bdd: declarative scenarios - an outline for the data rows, Tosca names as titles, no clicks or field locators", /Scenario Outline:/.test(featureText) && /Examples: <name>/.test(featureText) && /TC002\.01/.test(featureText) && !/click|getBy|locator\(/i.test(featureText), featureText.slice(0, 600));
r = await t2p(["verify", "--target", target3, "--run", "--mutate-checks", "all"]);
const vb = r.json;
const LB = JSON.parse(readFileSync(join(target3, "migration", "ledger.json"), "utf8"));
const mb = Object.values(LB.tests).filter((t) => t.gates?.mutationChecks);
check("bdd: type-check, discovery and recount from features, steps and flows", vb?.typecheck === true && vb?.listed === 6 && vb?.checkMismatches?.length === 0, r.out.slice(-1500));
check("bdd: L3 - every check of every passing scenario mutated once (feature values and step or flow checks), every mutant killed", mb.length >= 4 && mb.every((t) => t.gates.mutationChecks.mutated === t.gates.mutationChecks.total && t.gates.mutationChecks.killed === t.gates.mutationChecks.mutated && t.gates.mutationChecks.total >= 1), JSON.stringify(mb.map((t) => [t.name, t.gates.mutationChecks.total, t.gates.mutationChecks.killed, t.gates.mutationChecks.survived])));
{
  // M6: the CI scripts work in a generated project: the secret scan's positive control and the CI image check.
  const run = (f, args = []) => new Promise((done) => { const c = spawn(process.execPath, [join(target3, "scripts", f), ...args], { cwd: target3 }); let o = ""; c.stdout.on("data", (d) => (o += d)); c.on("close", (code) => done({ code, out: o })); });
  const st = await run("scan-secrets.mjs", ["--self-test"]);
  const cc = await run("check-ci.mjs");
  check("ci scripts: the secret scan finds 3 of 3 planted secrets; the CI image check passes", st.code === 0 && /3 of 3 planted secrets found/.test(st.out) && cc.code === 0, st.out + cc.out);
}
check("bdd: no mutant left behind", !readdirSync(target3, { recursive: true }).map(String).some((f) => /t2p-mutant/.test(f)) && !featureText.includes("__t2p_mutant__"));
healthy.server.close();
const faulty2 = await startApp({ port, fault: true });
r = await t2p(["verify", "--target", target3, "--run"]);
const LB2 = JSON.parse(readFileSync(join(target3, "migration", "ledger.json"), "utf8"));
const failedB = Object.values(LB2.tests).filter((t) => t.gates?.run?.results?.some((x) => x.status === "failed") && !t.unresolved?.length);
check("bdd: fault run - the failing scenarios name the Tosca step that failed (L6)", failedB.length >= 1 && failedB.every((t) => t.gates.run.results.filter((x) => x.status === "failed").every((x) => x.failedStep === "Check the result")), JSON.stringify(failedB.map((t) => [t.name, t.gates.run.results.map((x) => [x.status, x.failedStep])])));
faulty2.server.close();

// 8b. rc8 (S6): level debt reaches the ledger, so --mutate-checks risk mutates every check of such a test.
{
  const target4 = join(work, "layered-debt");
  r = await t2p(["generate", "--layout", "layered", "--snapshot", snap3, "--target", target4, "--analysis", join(work, "analysis", "architecture.json"), "--platform", "web", "--playwright-version", "1.64.1"]);
  symlinkSync(nm, join(target4, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  const LD = JSON.parse(readFileSync(join(target4, "migration", "ledger.json"), "utf8"));
  const debt = Object.values(LD.tests).filter((t) => t.levelDebt?.length);
  const h3 = await startApp({ port });
  r = await t2p(["verify", "--target", target4, "--run", "--mutate-checks", "risk"]);
  h3.server.close();
  const LD2 = JSON.parse(readFileSync(join(target4, "migration", "ledger.json"), "utf8"));
  const full = Object.values(LD2.tests).filter((t) => t.levelDebt?.length && t.gates?.mutationChecks);
  check("risk: a test with level debt gets every check mutated (budget full), the others one", debt.length >= 1 && full.length >= 1 && full.every((t) => t.gates.mutationChecks.budget === "full" && t.gates.mutationChecks.mutated === t.gates.mutationChecks.total) && Object.values(LD2.tests).filter((t) => !t.levelDebt?.length && t.gates?.mutationChecks).every((t) => t.gates.mutationChecks.budget === "risk"), JSON.stringify(Object.values(LD2.tests).map((t) => [t.name, t.levelDebt, t.gates?.mutationChecks?.budget, t.gates?.mutationChecks?.mutated, t.gates?.mutationChecks?.total])));
}

// 8c. M9 lab: on Pega, a Tosca value that holds only the host and starts a page address takes the environment file's
// origin (found on a lab: the kept sign-in still went to the old host); a re-run without --plan or --analysis keeps
// the project's own plan and analysis, so the layout and the Pega layer are not lost.
{
  const target6 = join(work, "layered-pega");
  mkdirSync(join(target6, "migration"), { recursive: true });
  cpSync(join(work, "analysis", "architecture.json"), join(target6, "migration", "architecture.json"));
  writeFileSync(join(target6, "migration", "plan.json"), JSON.stringify({ format: 1, architecture: "A" }));
  r = await t2p(["generate", "--snapshot", snap3, "--target", target6, "--platform", "pega-constellation", "--playwright-version", "1.64.1"]);
  const cfgText = existsSync(join(target6, "src", "support", "configurations.ts")) ? readFileSync(join(target6, "src", "support", "configurations.ts"), "utf8") : "";
  const fixText = existsSync(join(target6, "src", "fixtures", "test.ts")) ? readFileSync(join(target6, "src", "fixtures", "test.ts"), "utf8") : "";
  const chText = existsSync(join(target6, "migration", "changes.md")) ? readFileSync(join(target6, "migration", "changes.md"), "utf8") : "";
  check("pega: the host value at the start of a page address is marked origin and takes the environment's origin, recorded in changes.md", r.code === 0 && /"BaseUrl": \{[^}]*"origin": true/.test(cfgText) && /environmentOrigin: environment\.origin/.test(fixText) && /the host in BaseUrl comes from the environment file/.test(chText), r.out.slice(-400) + cfgText.slice(0, 300));
  r = await t2p(["generate", "--snapshot", snap3, "--target", target6, "--playwright-version", "1.64.1"]);
  const fixAgain = existsSync(join(target6, "src", "fixtures", "test.ts")) ? readFileSync(join(target6, "src", "fixtures", "test.ts"), "utf8") : "";
  check("re-run without --plan or --analysis keeps the project's layout and Pega layer, writes nothing new", r.code === 0 && r.json?.newFiles === 0 && r.json?.updated === 0 && fixAgain === fixText && existsSync(join(target6, "src", "pega")), r.out.slice(-400));
}

// 9. M7: the 0.2.1 flat project (with a page the team changed) becomes layered in place.
const healthy2 = await startApp({ port });
r = await t2p(["generate", "--layout", "layered", "--snapshot", snap3, "--target", target, "--playwright-version", "1.64.1"]);
const up = r.json?.upgradeFrom021;
check("upgrade 0.2.1: unchanged flat files move to migration/retired-0.2.1, the team's changed page is listed, config replaced", r.code === 0 && up?.retired > 3 && up.changedByTeam.includes("pages/ApplyPagePage.ts") && existsSync(join(target, "migration", "retired-0.2.1", "t2p", "runtime.ts")) && !existsSync(join(target, "t2p", "runtime.ts")) && /layered/.test(readFileSync(join(target, "playwright.config.ts"), "utf8")) && existsSync(join(target, "src", "screens")), JSON.stringify(up));
// The team carries its change over and retires the old page, as the output says.
renameSync(join(target, "pages", "ApplyPagePage.ts"), join(target, "migration", "retired-0.2.1", "pages", "ApplyPagePage.team.ts"));
r = await t2p(["verify", "--target", target, "--run"]);
L = ledger();
check("upgrade 0.2.1: the layered project type-checks, lists and passes (TC1 in both configurations), ledger v2", r.json?.typecheck === true && r.json?.listed === 6 && r.json?.checkMismatches?.length === 0 && L.version === 2 && runOf("Apply for a loan").length === 2 && runOf("Apply for a loan").every((x) => x.status === "passed"), r.out.slice(-1500));
healthy2.server.close();

mock.server.close();
console.log(`\nwork dir: ${work}\n${results.filter(Boolean).length} passed, ${results.filter((x) => !x).length} failed`);
process.exit(results.every(Boolean) ? 0 : 1);
