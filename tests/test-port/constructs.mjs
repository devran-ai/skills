#!/usr/bin/env node
// Offline check of the Tosca constructs the e2e fixture lacks (fixtures/workspace-constructs.mjs): tables (Select,
// Constraint), {CALC}, {TDS}, an API request with header and payload, SAP and Mobile modules, a missing TCP in an
// ExecutionList configuration and in no list, Recovery and CleanUp scenarios. Each must end up as the product docs say
// (guide "Limits", references/semantics.md, support-matrix.md): failing test with its reason, Keep, note, or reported
// gap; and nothing may pass silently. Chain: mock MCP -> extract -> inventory -> analyse -> generate (layered, with
// the analysis) -> tsc -> list -> run against fixtures/app.mjs -> report.
// usage: T2P_TMP=<dir> node constructs.mjs --node-modules <dir with @playwright/test and typescript>
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWork } from "./fixtures/tmp.mjs";
import { workspaceConstructs } from "./fixtures/workspace-constructs.mjs";
import { startMockMcp } from "./fixtures/mock-mcp.mjs";
import { startApp } from "./fixtures/app.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "..", "plugins", "test-port", "scripts", "t2p.mjs");
const nmArg = process.argv[process.argv.indexOf("--node-modules") + 1];
const nm = nmArg ? resolve(nmArg) : null;
if (!nm || !existsSync(join(nm, "@playwright", "test"))) { console.error("usage: node constructs.mjs --node-modules <dir with @playwright/test and typescript>"); process.exit(2); }
const work = makeWork("t2p-constructs-");
const TOKEN = "TEST-TOKEN-not-real";
const SECRET = "s3cret-demo";
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} [${Math.round(performance.now() / 1000)}s] ${name}${!ok && detail ? ` [${String(detail).slice(0, 500)}]` : ""}`); };
const t2p = (args, env = {}) => new Promise((done) => {
  const c = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, MCP_LOCAL_AUTH_TOKEN: TOKEN, T2P_SECRET_PASSWORD: SECRET, ...env } });
  let stdout = "", stderr = "";
  c.stdout.on("data", (d) => (stdout += d));
  c.stderr.on("data", (d) => (stderr += d));
  c.on("close", (code) => {
    let json = null;
    const m = /\{[\s\S]*\}\s*$/.exec(stdout);
    if (m) { try { json = JSON.parse(m[0]); } catch { /* not json */ } }
    if (!json) { const i = stdout.indexOf("{\n"); if (i >= 0) { try { json = JSON.parse(stdout.slice(i, stdout.lastIndexOf("\n}") + 2)); } catch { /* not json */ } } }
    done({ code, out: stdout + stderr, json });
  });
});
const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);

const NAMES = {
  K1: "Constructs - Tables - Select a row by constraint",
  K2: "Constructs - Expressions - CALC in a value",
  K3: "Constructs - Expressions - TDS reference",
  K4: "Constructs - API - Create application",
  K5: "Constructs - SAP - Create sales order",
  K6: "Constructs - Mobile - Status on the phone",
  K7: "Constructs - Configuration - Region missing in Nightly",
  K8: "Constructs - Configuration - Not in any list",
  K9: "Constructs - Recovery - Login with recovery and cleanup",
};
const UNSUPPORTED = ["K1", "K2", "K3", "K4"];

const app = await startApp();
const ws = workspaceConstructs({ appUrl: app.url });
const mock = await startMockMcp({ ws, token: TOKEN });
try {
  // 1. Extract.
  const snap = join(work, "snap");
  let r = await t2p(["extract", "--snapshot", snap, "--url", mock.url, "--pace", "0"]);
  check("extract: the constructs workspace is read completely", r.code === 0 && r.json?.consistent === true, r.out.slice(-600));

  // 2. Inventory.
  r = await t2p(["inventory", "--snapshot", snap, "--out", join(work, "inv")]);
  const inv = readJson(join(work, "inv", "inventory.json"));
  const invMd = existsSync(join(work, "inv", "inventory.md")) ? readFileSync(join(work, "inv", "inventory.md"), "utf8") : "";
  const cov = (k) => inv?.coverage?.find((c) => c.construct === k);
  check("inventory: 9 TestCases, all ready", inv?.testcases?.total === 9 && inv.testcases.ready === 9, JSON.stringify(inv?.testcases));
  check("inventory: table ActionModes Select and Constraint counted and not converted automatically today", inv?.actionModes?.Select >= 1 && inv.actionModes.Constraint >= 1 && cov("action:Select")?.unresolvedToday >= 1 && cov("action:Constraint")?.unresolvedToday >= 1 && cov("steering:$/#")?.count >= 1, JSON.stringify(inv?.coverage?.filter((c) => /action|steering/.test(c.construct))));
  check("inventory: {CALC} and {TDS} counted and not converted automatically today", inv?.tokens?.CALC >= 1 && inv.tokens.TDS >= 1 && cov("token:CALC")?.unresolvedToday >= 1 && cov("token:TDS")?.unresolvedToday >= 1, JSON.stringify(inv?.coverage?.filter((c) => /token/.test(c.construct))));
  check("inventory: the API module is counted as api; its payload/headers are not converted automatically today", inv?.modules?.byTestType?.api === 1 && cov("module:api")?.count >= 1 && cov("module:api")?.unresolvedToday >= 1, JSON.stringify([inv?.modules?.byTestType, cov("module:api")]));
  check("inventory: SAP and Mobile modules classified non-web", inv?.modules?.byTestType?.["non-web"] === 2 && cov("module:non-web")?.count === 2 && ["SAP VA01 Create Sales Order", "Loan App (Android) - Status"].every((n) => inv.modules.list.find((m) => m.name === n)?.testType === "non-web"), JSON.stringify(inv?.modules?.list));
  const gap = (k) => inv?.tcpGaps?.filter((g) => g.test === NAMES[k]) ?? [];
  check("inventory: missing TCP reported in tcpGaps for the ExecutionList configuration that lacks it", gap("K7").length === 1 && gap("K7")[0].context === "Nightly - Lab" && gap("K7")[0].missing.join() === "Region", JSON.stringify(inv?.tcpGaps));
  check("inventory: missing TCP reported for the TestCase in no ExecutionList", gap("K8").length === 1 && /no ExecutionList/.test(gap("K8")[0].context) && gap("K8")[0].missing.join() === "Region" && inv.testcases.notInExecutionList.some((x) => x.name === NAMES.K8), JSON.stringify(inv?.tcpGaps));
  check("inventory: no false TCP gap for TestCases whose configuration has every parameter", inv?.tcpGaps?.length === 2, JSON.stringify(inv?.tcpGaps));
  check("inventory.md: the missing parameters are listed under their own heading", /## Configuration parameters missing/.test(invMd) && invMd.includes(`**${NAMES.K7}** in Nightly - Lab: Region`) && invMd.includes(`**${NAMES.K8}**`), invMd.slice(0, 300));
  check("inventory: Recovery and CleanUp scenarios counted as context and construct", inv?.context?.recoveryScenarios >= 1 && inv.context.cleanupScenarios >= 1 && cov("recovery/cleanup")?.count >= 1, JSON.stringify([inv?.context, cov("recovery/cleanup")]));
  check("inventory: no secret value in the output", !JSON.stringify(inv ?? {}).includes(SECRET) && !invMd.includes(SECRET));

  // 3. Analyse.
  r = await t2p(["analyse", "--snapshot", snap, "--out", join(work, "analysis")]);
  const arch = readJson(join(work, "analysis", "architecture.json"));
  const archMd = existsSync(join(work, "analysis", "architecture.md")) ? readFileSync(join(work, "analysis", "architecture.md"), "utf8") : "";
  const dec = (k) => arch?.decisions?.find((d) => d.name === NAMES[k]);
  check("analyse: a decision for every TestCase", arch?.decisions?.length === 9, r.out.slice(-400));
  check("analyse: SAP and Mobile TestCases are Keep (non-web engine: not a Playwright target)", /^Keep/.test(dec("K5")?.decision ?? "") && /^Keep/.test(dec("K6")?.decision ?? ""), JSON.stringify([dec("K5"), dec("K6")].map((d) => d && [d.decision, d.reason])));
  check("analyse: the unsupported web/API constructs are Move (generated as failing tests, not dropped)", UNSUPPORTED.every((k) => dec(k)?.decision === "Move"), JSON.stringify(UNSUPPORTED.map((k) => dec(k)?.decision)));
  check("analyse: missing TCP per TestCase; config suggestion only where one fits (no ExecutionList)", dec("K7")?.missingTcps?.join() === "Region" && dec("K7").configSuggestion === null && dec("K8")?.missingTcps?.join() === "Region" && dec("K8").configSuggestion?.id === "EL1", JSON.stringify([dec("K7"), dec("K8")].map((d) => d && [d.missingTcps, d.configSuggestion])));
  const fix = archMd.split("### Fix before generating")[1]?.split("\n## ")[0] ?? "";
  check("analyse: architecture.md \"Fix before generating\" lists both gaps, with the configuration suggestion for the unlisted TestCase", fix.includes(`**${NAMES.K7}**: configuration parameters missing: Region.`) && new RegExp(`\\*\\*${NAMES.K8}\\*\\*: configuration parameters missing: Region\\. Not in any ExecutionList; proposed: run it with configuration "Regression - Lab"`).test(fix), fix || archMd.slice(-800));

  // 4. Generate (Blueprint A, layered) with the analysis decisions.
  const target = join(work, "target");
  r = await t2p(["generate", "--layout", "layered", "--snapshot", snap, "--target", target, "--analysis", join(work, "analysis", "architecture.json"), "--playwright-version", "1.65.0"]);
  check("generate", r.code === 0, r.out.slice(-800));
  symlinkSync(nm, join(target, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  let L = readJson(join(target, "migration", "ledger.json"));
  const lt = (k) => Object.values(L?.tests ?? {}).find((t) => t.name === NAMES[k]);
  const specOf = (k) => (lt(k)?.file && existsSync(join(target, lt(k).file)) ? readFileSync(join(target, lt(k).file), "utf8") : "");
  const bodyOf = (k) => { const s = specOf(k); const i = s.indexOf(`test(${JSON.stringify(NAMES[k])},`); if (i < 0) return ""; const j = s.indexOf("\ntest(", i + 1); return s.slice(i, j < 0 ? undefined : j); };
  check("generate: every TestCase in the ledger once", Object.keys(L?.tests ?? {}).length === 9, Object.keys(L?.tests ?? {}).join(", "));
  check("tables: generated as unresolved with the reason ActionMode Select and ActionMode Constraint", lt("K1")?.status === "generated:unresolved" && lt("K1").unresolved.some((u) => /ActionMode Select/.test(u)) && lt("K1").unresolved.some((u) => /ActionMode Constraint/.test(u)) && /throw t2pUnresolved\("#2: ActionMode Select/.test(bodyOf("K1")) && /throw t2pUnresolved\("Status: ActionMode Constraint/.test(bodyOf("K1")), JSON.stringify(lt("K1")?.unresolved));
  check("{CALC}: generated as unresolved with its reason", lt("K2")?.status === "generated:unresolved" && lt("K2").unresolved.some((u) => /\{CALC\}/.test(u)) && /throw t2pUnresolved\("Amount: \{CALC\}"\)/.test(bodyOf("K2")), JSON.stringify(lt("K2")?.unresolved));
  check("{TDS}: generated as unresolved with its reason", lt("K3")?.status === "generated:unresolved" && lt("K3").unresolved.some((u) => /\{TDS\}/.test(u)) && /throw t2pUnresolved\("Age: \{TDS\}"\)/.test(bodyOf("K3")), JSON.stringify(lt("K3")?.unresolved));
  check("API request with header and payload: generated as unresolved with its reason, nothing sent", lt("K4")?.status === "generated:unresolved" && lt("K4").unresolved.some((u) => /API request values .*Content-Type.*Payload.*headers\/payload/.test(u)) && /throw t2pUnresolved\("Send the request: API request payload\/headers"\)/.test(bodyOf("K4")) && !/apiSend/.test(bodyOf("K4")), JSON.stringify(lt("K4")?.unresolved));
  check("SAP and Mobile: not generated, recorded as Keep", ["K5", "K6"].every((k) => lt(k)?.file === null && lt(k).status === "not-migrated:keep"), JSON.stringify(["K5", "K6"].map((k) => lt(k) && [lt(k).status, lt(k).file, lt(k).unresolved])));
  const screens = Object.keys(L?.files ?? {}).filter((f) => /^src\/screens\//.test(f));
  const nonWebScreens = screens.filter((f) => /Module "(SAP VA01 Create Sales Order|Loan App \(Android\) - Status)"/.test(readFileSync(join(target, f), "utf8")));
  check("SAP and Mobile: no web screen (locators) is generated for a non-web module", screens.length >= 1 && nonWebScreens.length === 0, nonWebScreens.join(", "));
  check("Recovery/CleanUp: listed as notes (review), not generated", ["Recovery scenarios", "Reset the session"].every((n) => lt("K9")?.review?.some((x) => x.startsWith(`${n}: `) && /no 1:1 target/.test(x))) && /\/\/ RecoveryScenarioCollection: .*: Recovery scenarios/.test(bodyOf("K9")) && /\/\/ CleanUpScenario: .*: Reset the session/.test(bodyOf("K9")) && !/cleanup=1|Click OK on the dialog/.test(bodyOf("K9")), JSON.stringify(lt("K9")?.review));
  check("missing-TCP TestCases are generated (the run reports the gap), K7 only in its own configuration", lt("K7")?.status === "generated" && /@cfg-nightly-lab/.test(bodyOf("K7")) && !/@cfg-regression-lab/.test(bodyOf("K7")) && lt("K8")?.status === "generated" && /@cfg-default/.test(bodyOf("K8")), JSON.stringify([lt("K7"), lt("K8")].map((t) => t && [t.status, t.file])));
  const allGen = Object.keys(L?.files ?? {}).filter((f) => /^(src|tests)\//.test(f)).map((f) => readFileSync(join(target, f), "utf8")).join("\n");
  check("no credentials in generated code", !allGen.includes(SECRET));

  // 5. Verify: tsc, list, run against the app.
  r = await t2p(["verify", "--target", target, "--run"]);
  const v = r.json;
  L = readJson(join(target, "migration", "ledger.json"));
  const runs = (k) => lt(k)?.gates?.run?.results ?? [];
  const withFile = Object.values(L.tests).filter((t) => t.file);
  // One listed test per configuration tag of each generated test.
  const cfgTags = (t) => { const s = readFileSync(join(target, t.file), "utf8"); const m = new RegExp(`test\\(${JSON.stringify(t.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}, \\{ tag: (\\[[^\\]]*\\])`).exec(s); return m ? JSON.parse(m[1]).filter((x) => /^@cfg-/.test(x)).length : 0; };
  const expectListed = withFile.reduce((n, t) => n + cfgTags(t), 0);
  check("verify: the generated project type-checks", v?.typecheck === true, r.out.slice(-1500));
  check("verify: every generated test is listed (one per configuration)", v?.listed === expectListed && v.listed >= 7, `${v?.listed} listed, ${expectListed} expected`);
  check("verify: no static fake-success findings and no check-count mismatches", v?.staticFindings === 0 && v?.checkMismatches?.length === 0, JSON.stringify([v?.staticFindings, v?.checkMismatches]));
  check("run: tables, CALC, TDS and API tests fail with their unresolved reason, never pass", UNSUPPORTED.every((k) => runs(k).length >= 1 && runs(k).every((x) => x.status === "failed" && /t2p unresolved/.test(x.error ?? "") && !x.blocked)), JSON.stringify(UNSUPPORTED.map((k) => runs(k).map((x) => [x.status, String(x.error).slice(0, 80)]))));
  check("run: the missing-TCP tests do not pass; they are blocked with the parameter named", ["K7", "K8"].every((k) => runs(k).length === 1 && runs(k)[0].status !== "passed" && runs(k)[0].blocked && /configuration parameter "Region" is not defined/.test(runs(k)[0].error ?? "")), JSON.stringify(["K7", "K8"].map((k) => runs(k))));
  check("run: the TestCase with Recovery/CleanUp notes runs its real steps and passes", runs("K9").length === 1 && runs("K9")[0].status === "passed", JSON.stringify(runs("K9")));
  check("verify summary: only the clean TestCase passed; failed and blocked are counted apart", v?.run?.passed === 1 && v.run.failed === runs("K1").length + runs("K2").length + runs("K3").length + runs("K4").length + (runs("K5").length + runs("K6").length) && v.run.blocked === 2 && v.migrated?.passed === 1, JSON.stringify(v?.run) + JSON.stringify(v?.migrated));
  check("verify exits 1 (a test really failed)", r.code === 1, String(r.code));

  // 6. Report: none of the unsupported or blocked tests is closed.
  r = await t2p(["report", "--target", target]);
  const rep = existsSync(join(target, "migration", "report.md")) ? readFileSync(join(target, "migration", "report.md"), "utf8") : r.out;
  const statusOf = (k) => rep.split("\n").find((l) => l.startsWith(`| ${NAMES[k]} |`))?.split("|").at(-2)?.trim() ?? null;
  check("report: unsupported and blocked TestCases stay open, with the reason", [...UNSUPPORTED, "K7", "K8"].every((k) => /^open/.test(statusOf(k) ?? "")) && /^open \(blocked: /.test(statusOf("K7") ?? "") && rep.includes("## Unresolved (per test)"), JSON.stringify([...UNSUPPORTED, "K7", "K8"].map(statusOf)));
  check("report: SAP and Mobile are recorded as keep, not as migrated or open", ["K5", "K6"].every((k) => statusOf(k) === "keep"), JSON.stringify(["K5", "K6"].map(statusOf)));
} finally {
  mock.server.close();
  app.server.close();
}
console.log(`\nwork dir: ${work}\n${results.filter(Boolean).length} passed, ${results.filter((x) => !x).length} failed`);
process.exit(results.every(Boolean) ? 0 : 1);
