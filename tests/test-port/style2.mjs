#!/usr/bin/env node
// Second-style end-to-end check (is the generator overfitted to fixtures/workspace.mjs?): a Dutch insurance-claim app
// (fixtures/app2.mjs) and a Tosca workspace written in another style (fixtures/workspace-style2.mjs): 3-level folders,
// names with spaces and special characters, identification by Name/ClassName/InnerText, nested blocks with business
// parameters passed through two levels, a buffer across steps, 4 template rows, two configurations, a disabled
// TestCase and an unsupported {XL} value. Full chain: mock MCP -> extract -> inventory -> analyse -> generate
// (Blueprint A layered, Blueprint B bdd) -> tsc -> list -> run -> L3 mutation of every check.
// A control variant of the same workspace adds a CssSelector next to ClassName/InnerText, so the rest of the chain is
// proven even where the Name/ClassName/InnerText rules fail.
// usage: T2P_TMP=<dir> node style2.mjs --node-modules <dir with @playwright/test, typescript and playwright-bdd>
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWork } from "./fixtures/tmp.mjs";
import { workspaceStyle2 } from "./fixtures/workspace-style2.mjs";
import { startMockMcp } from "./fixtures/mock-mcp.mjs";
import { startApp2 } from "./fixtures/app2.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "..", "plugins", "test-port", "scripts", "t2p.mjs");
const nmArg = process.argv[process.argv.indexOf("--node-modules") + 1];
const nm = nmArg ? resolve(nmArg) : null;
if (!nm || !existsSync(join(nm, "@playwright", "test"))) { console.error("usage: node style2.mjs --node-modules <dir with @playwright/test, typescript and playwright-bdd>"); process.exit(2); }
const work = makeWork("t2p-style2-");
// Depth of the L3 mutation passes. deep (default when run by hand): every check of every passing test, on both blueprints
// and both variants. lean (what tests/run-plugin-tests.mjs sets): a risk sample on Blueprint A and B of the main variant and
// none on the control variant, because one pass costs about 9 minutes (one Playwright run per mutant) and tests/test-port/e2e.mjs
// already proves the every-check pass on both blueprints.
const LEAN = process.env.PLUGIN_TESTS_DEPTH === "lean";
const TOKEN = "TEST-TOKEN-not-real";
const SECRET = "geheim-123";
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} [${Math.round(performance.now() / 1000)}s] ${name}${!ok && detail ? ` [${String(detail).slice(0, 500)}]` : ""}`); };
const t2p = (args, env = {}) => new Promise((done) => {
  const c = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, MCP_LOCAL_AUTH_TOKEN: TOKEN, T2P_SECRET_WACHTWOORD: SECRET, ...env } });
  let stdout = "", stderr = "";
  c.stdout.on("data", (d) => (stdout += d));
  c.stderr.on("data", (d) => (stderr += d));
  c.on("close", (code) => {
    let json = null;
    const i = stdout.indexOf("{\n");
    if (i >= 0) { try { json = JSON.parse(stdout.slice(i, stdout.indexOf("\n}", i) + 2)); } catch { /* not json */ } }
    done({ code, out: stdout + stderr, json });
  });
});
const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);
// Hashes of the project's own sources (not node_modules or run output), to prove mutation restores every file.
const sourceHashes = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true }).map(String).filter((f) => !/^(node_modules|test-results|playwright-report|\.features-gen|migration)\b/.test(f) && /\.(ts|feature)$/.test(f)).sort().map((f) => [f, createHash("sha1").update(readFileSync(join(dir, f))).digest("hex")]));
const files = (dir, re) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).map(String).filter((f) => re.test(f)) : []);

const N = {
  A: "Schade - Indienen - Claim met twee regels",
  N: "Schade - Indienen - Geneste parameters",
  O: "Schade - Indienen - Opmerking via technische naam",
  D: "Oude claimflow (uitgeschakeld)",
  X: "Schade - Overzicht - Polis uit Excel",
};
const ROWS = ["TC010.01 Beoordeling_Laag", "TC010.02 Beoordeling_Grens", "TC010.03 Beoordeling_Midden", "TC010.04 Beoordeling_Hoog"];
const PASSING = [N.A, ...ROWS, N.N, N.O];

const app = await startApp2();
const mockP = await startMockMcp({ ws: workspaceStyle2({ appUrl: app.url }), token: TOKEN });
const mockC = await startMockMcp({ ws: workspaceStyle2({ appUrl: app.url, cssFallback: true }), token: TOKEN });

// Run and L3 checks on a generated target; tag names the variant and blueprint in every check.
// mutation: "deep" (alias check on one test, then every check), "all" (every check), "risk" (sample) or "none".
async function verifyChain(tag, target, { expectPass = PASSING, mutation = "deep" } = {}) {
  let r = await t2p(["verify", "--target", target, "--run"]);
  const v = r.json;
  let L = readJson(join(target, "migration", "ledger.json"));
  const lt = (n) => Object.values(L.tests).find((t) => t.name === n);
  const runs = (n) => lt(n)?.gates?.run?.results ?? [];
  check(`${tag}: type-check passes`, v?.typecheck === true, r.out.slice(-1500));
  check(`${tag}: 9 tests listed (claim in 2 configurations, 4 rows, 3 single, 1 unsupported)`, v?.listed === 9, `${v?.listed} listed; ${r.out.slice(-400)}`);
  check(`${tag}: no static findings, no check-count mismatches`, v?.staticFindings === 0 && v?.checkMismatches?.length === 0, JSON.stringify([v?.staticFindings, v?.checkMismatches]));
  check(`${tag}: the claim passes in both configurations (each with its own user from the TCP override)`, runs(N.A).length === 2 && runs(N.A).every((x) => x.status === "passed") && new Set(runs(N.A).map((x) => x.project)).size === 2, JSON.stringify(runs(N.A).map((x) => [x.project, x.status, x.failedStep, String(x.error).slice(0, 160)])));
  check(`${tag}: all 4 template rows pass`, ROWS.every((n) => runs(n).length === 1 && runs(n)[0].status === "passed"), JSON.stringify(ROWS.map((n) => runs(n).map((x) => [x.status, x.failedStep, String(x.error).slice(0, 120)]))));
  if (expectPass.includes(N.N)) check(`${tag}: business parameters passed through two block levels reach the inner block (TestCase passes)`, runs(N.N).length === 1 && runs(N.N)[0].status === "passed", JSON.stringify(runs(N.N).map((x) => [x.status, x.failedStep, String(x.error).slice(0, 200)])));
  if (expectPass.includes(N.O)) check(`${tag}: identification by the technical Name "remark_text" (differs from the Tosca name) finds the field (TestCase passes)`, runs(N.O).length === 1 && runs(N.O)[0].status === "passed", JSON.stringify(runs(N.O).map((x) => [x.status, x.failedStep, String(x.error).slice(0, 200)])));
  check(`${tag}: the {XL} TestCase fails with its unresolved reason, never passes`, runs(N.X).length === 1 && runs(N.X)[0].status === "failed" && /t2p unresolved/.test(runs(N.X)[0].error ?? ""), JSON.stringify(runs(N.X)));
  check(`${tag}: the disabled TestCase is not run`, lt(N.D)?.status === "not-migrated:disabled" && !lt(N.D)?.file && runs(N.D).length === 0, JSON.stringify(lt(N.D)?.status));
  check(`${tag}: verify exits 1 (the unsupported test fails on purpose)`, r.code === 1, String(r.code));
  const mutate = async (budget, extra = []) => {
    r = await t2p(["verify", "--target", target, "--mutate-checks", budget, ...extra]);
    L = readJson(join(target, "migration", "ledger.json"));
    const passed = Object.values(L.tests).filter((t) => t.gates?.run?.results?.length && t.gates.run.results.every((x) => x.status === "passed"));
    const mc = passed.map((t) => [t.name, t.gates.mutationChecks]);
    return { passed, mc, out: r.out };
  };
  if (mutation === "none") return L;
  if (mutation === "deep") {
    // The plan's budget word is "full" (references/decisions.md mutationBudget); the CLI takes it as all. Shown on one test:
    // a second whole-project pass would repeat the every-check pass below.
    await mutate("full", ["--grep", N.O.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")]);
    const x = Object.values(L.tests).find((t) => t.name === N.O)?.gates?.mutationChecks;
    check(`${tag}: --mutate-checks full mutates every check of the test it is given`, !!x && x.budget === "full" && x.total >= 1 && x.mutated + (x.notReached?.length ?? 0) === x.total, JSON.stringify(x));
  }
  const before = sourceHashes(target);
  if (mutation === "risk") {
    const m = await mutate("risk");
    check(`${tag}: L3 sample (risk budget) - mutants are killed, none survives`, m.passed.length >= 5 && m.mc.every(([, x]) => x && x.mutated >= 1 && x.killed === x.mutated && x.survived.length === 0), JSON.stringify(m.mc.map(([n, x]) => [n, x?.budget, x?.total, x?.mutated, x?.killed])));
  } else {
    const m = await mutate("all");
    check(`${tag}: L3 - every check of every passing test is mutated once (or shown as not run by it) and every mutant is killed`, m.passed.length >= 5 && m.mc.every(([, x]) => x && x.total >= 1 && x.mutated + (x.notReached?.length ?? 0) === x.total && x.killed === x.mutated), JSON.stringify(m.mc.map(([n, x]) => [n, x?.total, x?.mutated, x?.killed, x?.survived?.length, x?.inconclusive?.length])));
  }
  check(`${tag}: no mutant source left behind`, !readdirSync(target, { recursive: true }).map(String).some((f) => !/^(node_modules|test-results|playwright-report)\b/.test(f) && /t2p-mutant/.test(f) && /\.(ts|feature)$/.test(f)));
  check(`${tag}: every flow, step and feature file is byte-identical after mutation`, JSON.stringify(sourceHashes(target)) === JSON.stringify(before), "changed: " + Object.keys(before).filter((k) => before[k] !== sourceHashes(target)[k]).join(", "));
  return L;
}

try {
  // 1. Extract both variants.
  const snap = join(work, "snap"), snapC = join(work, "snap-control");
  let r = await t2p(["extract", "--snapshot", snap, "--url", mockP.url, "--pace", "0"]);
  check("extract: the style-2 workspace is read completely", r.code === 0 && r.json?.consistent === true, r.out.slice(-500));
  check("extract: the Password TCP value is not written to the snapshot", existsSync(join(snap, "tcps.json")) && !readFileSync(join(snap, "tcps.json"), "utf8").includes(SECRET));
  r = await t2p(["extract", "--snapshot", snapC, "--url", mockC.url, "--pace", "0"]);
  check("extract: the control variant is read completely", r.code === 0 && r.json?.consistent === true, r.out.slice(-500));

  // 2. Inventory.
  r = await t2p(["inventory", "--snapshot", snap, "--out", join(work, "inv")]);
  const inv = readJson(join(work, "inv", "inventory.json"));
  const cov = (k) => inv?.coverage?.find((c) => c.construct === k);
  check("inventory: 9 TestCases = 8 ready + 1 disabled; nothing in a sandbox", inv?.testcases?.total === 9 && inv.testcases.ready === 8 && inv.testcases.disabled === 1 && inv.testcases.sandboxOrPersonal.length === 0, JSON.stringify(inv?.testcases));
  check("inventory: both ExecutionLists counted (8 and 2 entries), no TCP gaps", inv?.executionLists?.map((l) => l.tests).join() === "8,2" && inv.tcpGaps.length === 0, JSON.stringify([inv?.executionLists, inv?.tcpGaps]));
  check("inventory: template rows, reused blocks, buffer and {XL} counted; only {XL} unresolved", cov("template:rows")?.count === 4 && cov("block:reused")?.count >= 9 && inv.actionModes.Buffer >= 1 && cov("token:XL")?.unresolvedToday === 1 && inv.generatorToday.testsWithUnresolved === 1, JSON.stringify(inv?.coverage));
  check("inventory: web identification without Id (Name/ClassName/InnerText read as text/name)", inv?.modules?.byTestType?.web === 5 && !inv.modules.byIdentification.id && inv.modules.byIdentification["text/name"] >= 10, JSON.stringify(inv?.modules));

  // 3. Analyse.
  const analysis = join(work, "analysis");
  r = await t2p(["analyse", "--snapshot", snap, "--out", analysis]);
  const arch = readJson(join(analysis, "architecture.json"));
  const dec = (n) => arch?.decisions?.find((d) => d.name === n);
  check("analyse: 8 Move, the disabled TestCase proposed for retirement", arch?.decisions?.length === 9 && arch.decisions.filter((d) => d.decision === "Move").length === 8 && /^Retire/.test(dec(N.D)?.decision ?? ""), JSON.stringify(arch?.decisions?.map((d) => [d.name, d.decision])));
  const blk = (n) => arch?.blocks?.find((b) => b.name === n);
  check("analyse: nested blocks found (Aanmelden nests Portaal openen; Claim vastleggen nests Schaderegel toevoegen)", blk("Aanmelden")?.nested?.includes("Portaal openen") && blk("Claim vastleggen")?.nested?.includes("Schaderegel toevoegen") && blk("Aanmelden").usedBy === 8, JSON.stringify(arch?.blocks));
  check("analyse: template rows and both ExecutionLists become signals; blueprints filled", arch?.signals?.some((s) => s.signal === "template rows" && /4 rows/.test(s.value)) && arch.signals.filter((s) => s.signal === "ExecutionList").length === 2 && ["A.md", "B.md"].every((f) => existsSync(join(analysis, "blueprints", f)) && !/\{\{\w+\}\}/.test(readFileSync(join(analysis, "blueprints", f), "utf8"))), JSON.stringify(arch?.signals?.map((s) => [s.signal, s.value])));

  // 4. Blueprint A (layered) on the style-2 workspace.
  const targetA = join(work, "a");
  r = await t2p(["generate", "--layout", "layered", "--snapshot", snap, "--target", targetA, "--analysis", join(analysis, "architecture.json"), "--playwright-version", "1.65.0"]);
  check("A: generate", r.code === 0 && r.json?.scope?.inScope === 9 && r.json.scope.generated === 8, r.out.slice(-600));
  symlinkSync(nm, join(targetA, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  const LA = readJson(join(targetA, "migration", "ledger.json"));
  const ltA = (n) => Object.values(LA?.tests ?? {}).find((t) => t.name === n);
  const read = (t, rel) => (existsSync(join(t, rel)) ? readFileSync(join(t, rel), "utf8") : "");
  const specs = files(join(targetA, "tests"), /\.spec\.ts$/);
  check("A: area specs, no Tosca folder names in paths; 4 flows; one data module with 4 rows", specs.length >= 2 && !specs.some((f) => /Particulier|Claims|Tests/.test(f)) && files(join(targetA, "src", "flows"), /\.ts$/).length === 4 && files(join(targetA, "src", "data"), /\.ts$/).length === 1 && (read(targetA, join("src", "data", files(join(targetA, "src", "data"), /\.ts$/)[0] ?? "x")).match(/"name": "TC010\.0\d/g) ?? []).length === 4, specs.join(", "));
  const flows = files(join(targetA, "src", "flows"), /\.ts$/).map((f) => read(targetA, join("src", "flows", f))).join("\n");
  check("A: nested blocks become flows calling flows", /await portaalOpenen\(page, t2p, /.test(flows) && /await schaderegelToevoegen\(page, t2p, /.test(flows) && /import \{ portaalOpenen \}/.test(flows), flows.slice(0, 400));
  const tcaSpec = read(targetA, ltA(N.A)?.file ?? "x");
  check("A: the buffer set on the confirmation is read two steps later on the overview", /t2p\.setBuffer\("Claimnummer"/.test(tcaSpec) && tcaSpec.indexOf('t2p.setBuffer("Claimnummer"') < tcaSpec.indexOf('t2p.v("{B[Claimnummer]}")'), tcaSpec.slice(0, 300));
  // Expected assertions are in the generated text itself (not only counted): a kept value, a Visible=False check, a check that reads the data row, a wildcard value.
  const specText = specs.map((f) => read(targetA, join("tests", f))).join("\n") + "\n" + flows;
  check("A: the expected assertions are present in the generated specs (value kept, Visible False -> toBeHidden, data-row check, wildcard value)", /toHaveText\(exactPattern\("350\.00"\)\)/.test(specText) && /\.foutmelding\)\.toBeHidden\(\)/.test(specText) && /toHaveText\(exactPattern\(row\.status\)[,)]/.test(specText) && /toHaveText\(exactPattern\("SCH-\*"\)/.test(specText), specText.split("\n").filter((l) => /expect/.test(l)).slice(0, 8).join(" | "));
  const cfgs = read(targetA, join("src", "support", "configurations.ts"));
  check("A: two configurations with their own TCP overrides; the password stays a secret", /"regressie-test"[\s\S]*"Gebruiker": \{\s*"value": "tester"/.test(cfgs) && /"rook-acceptatie"[\s\S]*"Gebruiker": \{\s*"value": "acceptant"/.test(cfgs) && !cfgs.includes(SECRET) && /@cfg-regressie-test/.test(tcaSpec) && /@cfg-rook-acceptatie/.test(tcaSpec), cfgs.slice(0, 600));
  check("A: the {XL} value is generated as a failing test with its reason; the disabled TestCase is not generated", ltA(N.X)?.status === "generated:unresolved" && ltA(N.X).unresolved.some((u) => /\{XL\}/.test(u)) && ltA(N.D)?.status === "not-migrated:disabled", JSON.stringify([ltA(N.X), ltA(N.D)].map((t) => t && [t.status, t.unresolved])));
  // Identification rules (generate.mjs selectorOf): Tag+ClassName -> tag.class, InnerText -> getByText, Name+Tag -> tag[name].
  const screens = files(join(targetA, "src", "screens"), /\.ts$/).map((f) => read(targetA, join("src", "screens", f))).join("\n");
  check("A: ClassName identification becomes a class locator (span.totaal, p.welkom, span.claimnummer)", ['locator("span.totaal")', 'locator("p.welkom")', 'locator("span.claimnummer")', 'locator("span.laatste-claim")'].every((s) => screens.includes(s)), screens.split("\n").filter((l) => /totaal|welkom|claimnummer|laatsteClaim =/.test(l)).join(" ; "));
  check("A: InnerText identification of a heading becomes a text locator", ['getByText("Schademelding", { exact: true })', 'getByText("Inloggen", { exact: true })'].every((s) => screens.includes(s)), screens.split("\n").filter((l) => /this\.kop =/.test(l)).join(" ; "));
  check("A: the technical Name parameter is used, not the Tosca attribute name (input[name=\"remark_text\"])", screens.includes('locator("input[name=\\"remark_text\\"]")'), screens.split("\n").filter((l) => /opmerking =/.test(l)).join(" ; "));
  check("A: names with spaces and special characters give valid identifiers and files", /export class ClaimFormulierV21/.test(screens) && /readonly bedrag: Locator;/.test(screens) && files(join(targetA, "src", "screens"), /\.ts$/).every((f) => /^[a-z0-9-]+\.ts$/.test(f)), files(join(targetA, "src", "screens"), /\.ts$/).join(", "));
  await verifyChain("A", targetA, { mutation: LEAN ? "risk" : "deep" });

  // 5. Blueprint B (bdd) on the same snapshot.
  const targetB = join(work, "b");
  r = await t2p(["generate", "--layout", "bdd", "--snapshot", snap, "--target", targetB, "--analysis", join(analysis, "architecture.json"), "--playwright-version", "1.65.0"]);
  check("B: generate", r.code === 0, r.out.slice(-600));
  symlinkSync(nm, join(targetB, "node_modules"), process.platform === "win32" ? "junction" : "dir");
  const feats = files(join(targetB, "features"), /\.feature$/);
  const featText = feats.map((f) => read(targetB, join("features", f))).join("\n");
  check("B: features with the Tosca names as titles, an outline for the 4 rows, no locators in Gherkin", feats.length >= 1 && /Scenario Outline:/.test(featText) && ROWS.every((n) => featText.includes(n)) && featText.includes(N.A) && !/getBy|locator\(|click\(/i.test(featText), featText.slice(0, 600));
  await verifyChain("B", targetB, { mutation: LEAN ? "risk" : "deep" });

  // 6. Control variant (CssSelector next to ClassName/InnerText): the rest of the chain on the same structure.
  for (const [tag, layout] of [["control A", "layered"], ["control B", "bdd"]]) {
    const t = join(work, `control-${layout}`);
    r = await t2p(["generate", "--layout", layout, "--snapshot", snapC, "--target", t, "--playwright-version", "1.65.0"]);
    check(`${tag}: generate`, r.code === 0, r.out.slice(-600));
    symlinkSync(nm, join(t, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    await verifyChain(tag, t, { expectPass: [N.A, ...ROWS, N.N], mutation: LEAN ? "none" : layout === "layered" ? "deep" : "all" });
  }
} finally {
  mockP.server.close();
  mockC.server.close();
  app.server.close();
}
console.log(`\nwork dir: ${work}\n${results.filter(Boolean).length} passed, ${results.filter((x) => !x).length} failed`);
process.exit(results.every(Boolean) ? 0 : 1);
