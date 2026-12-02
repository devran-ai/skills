#!/usr/bin/env node
// Unit checks for pure helpers (no network, no Playwright).
import { cpNames, cpPresent, SANDBOX, unresolvedCategory, testType } from "../../plugins/test-port/scripts/lib/inventory.mjs";
import { fillBlueprint } from "../../plugins/test-port/scripts/lib/analyse.mjs";
import { checkSites, proofLevels, terminalStatus, mutationRow, verifyExitCode, classifyMutant, codeHash } from "../../plugins/test-port/scripts/lib/verify.mjs";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compare } from "../../plugins/test-port/scripts/lib/compare.mjs";
import { label, regexShape, toWords, fromWords, expandBdd } from "../../plugins/test-port/scripts/lib/bdd.mjs";
import { writeProject, buildProject, negativeNameNote } from "../../plugins/test-port/scripts/lib/project.mjs";
import { ciFiles } from "../../plugins/test-port/scripts/lib/ci.mjs";
const results = [];
// Temp folders made by the checks below are removed when the process ends.
const made = [];
const mk = (prefix) => { const d = mkdtempSync(join(tmpdir(), prefix)); made.push(d); return d; };
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => process.exit(sig === "SIGINT" ? 130 : 143));
process.on("exit", () => { for (const d of made) { try { rmSync(d, { recursive: true, force: true }); } catch { /* best effort */ } } });
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} ${name}${!ok && detail ? ` [${detail}]` : ""}`); };

check("cpNames: plain and nested names", JSON.stringify(cpNames("a {CP[PEGA_Origin]} b {CP[PEGA_User_{B[PEGA_Persona]}]}")) === JSON.stringify(["PEGA_Origin", "PEGA_User_{B[PEGA_Persona]}"]), JSON.stringify(cpNames("a {CP[PEGA_Origin]} b {CP[PEGA_User_{B[PEGA_Persona]}]}")));
check("cpPresent: dynamic name matches a persona parameter", cpPresent("PEGA_User_{B[PEGA_Persona]}", ["PEGA_User_APP_LabAdmin"]) && !cpPresent("PEGA_User_{B[PEGA_Persona]}", ["PEGA_Origin"]));
check("cpPresent: plain name is case-insensitive", cpPresent("pega_origin", ["PEGA_Origin"]) && !cpPresent("PEGA_Missing", ["PEGA_Origin"]));
check("sandbox: whole folder names only", SANDBOX.test("/P/zzSandbox/x/TC") && SANDBOX.test("/P/Sandbox/TC") && SANDBOX.test("/P/Personal/TC") && !SANDBOX.test("/PersonalLoanRequest/04_TestCases/TC"), "");
check("unresolved categories", unresolvedCategory("x: ActionMode Constraint") === "action:Constraint" && unresolvedCategory('x: value condition "a"') === "condition:step/value" && unresolvedCategory("x: expression {CALC[1+1]} has no verified run-time equivalent") === "token:CALC");
check("test type from module properties", testType({ type: "ApiModule", engine: "API" }) === "api" && testType({ name: "DB Run SQL Statement", engine: "Framework" }) === "db" && testType({ engine: "Html", props: {} }) === "web" && testType({ engine: "Framework", props: {} }) === "tbox" && testType({ engine: "SAP", props: {} }) === "non-web");
check("blueprint placeholders are all filled from the analysis", !/\{\{\w+\}\}/.test(fillBlueprint("{{workspace}} {{caseTypeSlug}} {{persona}} {{sampleFlow}} {{sampleCheck}} {{signalsForB}} {{folders}}", { workspace: "W", platform: { caseTypes: ["Loan Request"] }, decisions: [{ decision: "Move", name: "T", area: "a", row: "r", levelDebt: { rules: ["ManualReviewNeeded"] } }], signals: [], areas: { a: ["T"] }, structure: { projects: ["gate"], folders: ["src/pega/"], personas: ["Officer"] }, blueprint: { signalsForB: [] } })));
{
  const body = `await expect(a.x).toHaveText(exactPattern("A"));\n  await expect(a.y).not.toHaveText(exactPattern("B"));\n  await expect(a.z).toBeVisible({ timeout: 1 });\n  if (await t2p.condition(async () => {\n    await expect(a.c).toBeVisible();\n  })) {}\n  await expect.poll(async () => 1).toBeGreaterThan(0);\n  await expect(a.w).toHaveScreenshot();`;
  const sites = checkSites(body);
  check("checkSites: condition checks are skipped, each check gets a killing mutation", sites.length === 5 && sites[0].how === "expected value changed" && /__t2p_mutant__/.test(sites[0].mutated) && sites[1].how === "negation removed" && sites[2].how === "target replaced by an element that never appears" && /filter\(\{ hasText: \/__t2p_mutant__\/ \}\)\)\.toBeVisible/.test(sites[2].mutated) && sites[3].how === "comparison inverted" && sites[4].mutated === null, JSON.stringify(sites.map((x) => x.how)));
}
{
  // LTS: proof counts only on the code it ran against (H3), and only true / "full" / "n/a" values close a level (H1, H2).
  const H = "h1";
  const gates = { typecheck: true, listed: true, lint: true, checksMatch: true, run: { codeHash: H, results: [{ status: "passed" }] }, mutationChecks: { codeHash: H, budget: "full", total: 3, mutated: 3, killed: 3, survived: [] }, stability: { codeHash: H, passed: true }, tosca: { codeHash: H, tosca: "Passed", match: "same", buildConfirmed: true, window: { required: 1, agreeing: 1 } } };
  const base = { status: "generated", file: "x", codeHash: H, gates };
  const with_ = (g, extra = {}) => ({ ...base, ...extra, gates: { ...gates, ...g } });
  check("proof levels: all proven on the current code with Tosca passed is migrated, L6 n/a", terminalStatus(base) === "migrated" && proofLevels(base).L6 === "n/a (Tosca passed)" && proofLevels(base).L3 === "full", terminalStatus(base));
  check("proof levels: a surviving mutant keeps the test open (never rounded up)", /L3 failed/.test(terminalStatus(with_({ mutationChecks: { codeHash: H, total: 3, mutated: 3, killed: 2, survived: [{}] } }))));
  check("proof levels: a risk sample is not proof (H1)", /L3 sampled \(1 of 12 checks\)/.test(terminalStatus(with_({ mutationChecks: { codeHash: H, budget: "risk", total: 12, mutated: 1, killed: 1, survived: [] } }))), terminalStatus(with_({ mutationChecks: { codeHash: H, budget: "risk", total: 12, mutated: 1, killed: 1, survived: [] } })));
  check("proof levels: a mutant that failed elsewhere is inconclusive, not killed (H4)", /L3 inconclusive/.test(terminalStatus(with_({ mutationChecks: { codeHash: H, total: 3, mutated: 2, killed: 2, survived: [], inconclusive: [{}] } }))));
  check("proof levels: a code change reopens L3-L5 (H3)", /L3 not run, L4 not run, L5 not run/.test(terminalStatus({ ...base, codeHash: "changed" })), terminalStatus({ ...base, codeHash: "changed" }));
  check("proof levels: a failed repetition since the last code change keeps L4 open (M2)", /L4 failed/.test(terminalStatus({ ...base, stabilityHistory: [{ codeHash: H, status: "timedOut" }] })) && terminalStatus({ ...base, stabilityHistory: [{ codeHash: "old", status: "timedOut" }] }) === "migrated");
  check("proof levels: L5 needs build evidence and the parity window (M1)", /L5 same verdict, build not confirmed/.test(terminalStatus(with_({ tosca: { ...gates.tosca, buildConfirmed: false } }))) && /L5 same in 2 of 5 Tosca runs/.test(terminalStatus(with_({ tosca: { ...gates.tosca, window: { required: 5, agreeing: 2 } } }))));
  check("proof levels: an acceptance counts on its own code only (M3)", terminalStatus(with_({ stability: { codeHash: H, passed: false }, accepted: { codeHash: H, reason: "r" } })) === "accepted" && /L4 failed/.test(terminalStatus(with_({ stability: { codeHash: H, passed: false }, accepted: { codeHash: "old", reason: "r" } }))));
  check("proof levels: L1 without lint shows it (L1 of the review)", proofLevels(with_({ lint: null })).L1 === "yes (no lint)" && terminalStatus(with_({ lint: null })) === "migrated");
  check("proof levels: excluded and covered are terminal", terminalStatus({ status: "not-migrated:exclude" }) === "exclude" && terminalStatus({ status: "covered" }) === "covered");
}
{
  // M12: the token is never sent over plain http to another machine.
  const { checkMcpUrl } = await import("../../plugins/test-port/scripts/lib/doctor.mjs");
  const ok = (u, o) => { try { checkMcpUrl(u, o); return true; } catch { return false; } };
  check("mcp url: plain http only to this machine, https anywhere, --allow-insecure overrides (M12)", ok("http://localhost:46248/mcp") && ok("http://127.0.0.1:1/mcp") && ok("https://tosca.example.test/mcp") && !ok("http://tosca.example.test/mcp") && ok("http://tosca.example.test/mcp", { allowInsecure: true }));
}
{
  // M5: a plain-text password in a password field is not copied: it becomes a step variable, with a note.
  const { redactPlainPasswords } = await import("../../plugins/test-port/scripts/lib/model.mjs");
  const m = { modules: { M: { attrs: { P: { name: "Password" }, U: { name: "User name" } } } }, blocks: {}, tests: [{ name: "T", steps: [{ name: "Sign in", moduleId: "M", values: [{ name: "User name", attrId: "U", actionMode: "Input", value: "demo" }, { name: "Password", attrId: "P", actionMode: "Input", value: "Plain-Pass-1" }, { name: "Password", attrId: "P", actionMode: "Input", value: "{CP[Password]}" }] }] }] };
  redactPlainPasswords(m);
  const vals = m.tests[0].steps[0].values;
  check("plain-text password: replaced by the secret marker and noted; user names and expressions untouched (M5)", vals[1].value === "<t2p:secret>" && vals[0].value === "demo" && vals[2].value === "{CP[Password]}" && !JSON.stringify(m).includes("Plain-Pass-1") && m.tests[0].plainPasswords?.[0] === "Sign in/Password");
}
{
  // H4: a mutant is killed only by a failure at the mutated check; elsewhere is not proof.
  const at = { file: "src/flows/a.ts", from: 10, to: 11 };
  const r = (status, frames, error = null) => [{ status, frames, error }];
  // Paths with spaces (for example "Application Support") are parsed whole.
  const { framesOfForTest } = await import("../../plugins/test-port/scripts/lib/verify.mjs");
  const fr = framesOfForTest("/x/A b/proj", "Error: e\n    at Object.<anonymous> (/x/A b/proj/steps/a/then.steps.ts:12:5)\n    at async /x/A b/proj/src/flows/f.ts:3:1\n    at y (/x/A b/proj/node_modules/z.js:1:1)");
  // A project reached through a symlink (macOS: /var -> /private/var) still owns frames that name its real path.
  if (process.platform !== "win32") {
    const real = realpathSync(mkdtempSync(join(tmpdir(), "t2p-real-")));
    const link = join(realpathSync(tmpdir()), `t2p-link-${process.pid}`);
    symlinkSync(real, link, "dir");
    try {
      const frL = framesOfForTest(link, `Error: e\n    at Object.<anonymous> (${real}/tests/a.spec.ts:7:3)`);
      check("mutant: frames match a project given through a symlink", frL.length === 1 && frL[0].file === "tests/a.spec.ts" && frL[0].line === 7, JSON.stringify(frL));
    } finally { unlinkSync(link); rmSync(real, { recursive: true, force: true }); }
  }
  check("mutant: stack frames keep paths with spaces, skip node_modules", fr.length === 2 && fr[0].file === "steps/a/then.steps.ts" && fr[0].line === 12 && fr[1].file === "src/flows/f.ts", JSON.stringify(fr));
  check("mutant: killed at its own check, elsewhere otherwise, survived on a pass", classifyMutant(r("failed", [{ file: "src/flows/a.ts", line: 11 }]), at) === "killed" && classifyMutant(r("timedOut", [{ file: "src/pega/signin.ts", line: 40 }]), at) === "elsewhere" && classifyMutant(r("failed", [], "Expected: \"x__t2p_mutant__\""), at) === "killed" && classifyMutant(r("passed", []), at) === "survived" && classifyMutant([], at) === "inconclusive");
  // H3: the code hash follows the test's own file and the shared generated code, not another test's spec.
  const dir = mk("t2p-unit-");
  mkdirSync(join(dir, "tests"), { recursive: true }); mkdirSync(join(dir, "src", "flows"), { recursive: true });
  writeFileSync(join(dir, "tests", "a.spec.ts"), "a"); writeFileSync(join(dir, "tests", "b.spec.ts"), "b"); writeFileSync(join(dir, "src", "flows", "f.ts"), "f");
  const led = { files: { "tests/a.spec.ts": "", "tests/b.spec.ts": "", "src/flows/f.ts": "" } };
  const t = { file: "tests/a.spec.ts" };
  const h0 = codeHash(dir, t, led);
  writeFileSync(join(dir, "tests", "b.spec.ts"), "b2"); const h1 = codeHash(dir, t, led);
  writeFileSync(join(dir, "src", "flows", "f.ts"), "f2"); const h2 = codeHash(dir, t, led);
  check("code hash: another spec does not reset the proof, a shared flow does", h0 === h1 && h1 !== h2);
}
{
  const ledger = { tests: { k: { key: "k", name: "T", file: "x", gates: { run: { results: [{ project: "l", status: "failed" }] } } } } };
  const res = { lists: [{ listId: "L", listName: "l", rows: [{ name: "T", Result: "Failed", ExecutionSessionId: "S", StartTime: "11/9/2026 9:00:00 AM" }, { name: "T", Result: "Passed", ExecutionSessionId: "S", StartTime: "11/9/2026 9:05:00 AM" }] }] };
  const c = compare(ledger, res, { slug: (n) => n });
  const blk = compare({ tests: { k: { key: "k", name: "T", file: "x", gates: { run: { results: [{ project: "l", status: "failed", blocked: "set T2P_SECRET_STEP_X" }] } } } } }, { lists: [{ listId: "L", listName: "l", rows: [{ name: "T", Result: "Failed", ExecutionSessionId: "S", StartTime: "11/9/2026 9:00:00 AM" }] }] }, { slug: (n) => n });
  check("compare: a test blocked in Playwright is not comparable, never the same as a Tosca failure", /^not comparable: blocked/.test(blk[0].rows[0].match), JSON.stringify(blk[0].rows[0]));
  check("compare: a Tosca pass after retry against a Playwright failure is its own category", c[0].rows[0].match === "Tosca passed after retry" && c[0].rows[0].retried === true, JSON.stringify(c[0].rows));
}
{
  // rc4 R6: the stage row counts risk-sampled kills, with the depth.
  const t = (m) => ({ file: "x", codeHash: "h", gates: { mutationChecks: { codeHash: "h", survived: [], ...m } } });
  const row = mutationRow([t({ budget: "risk", total: 7, mutated: 1, killed: 1 }), t({ budget: "full", total: 2, mutated: 2, killed: 2 }), t({ budget: "risk", total: 3, mutated: 1, killed: 0, survived: [{}] }), {}]);
  check("mutation row: only every-check kills count as proven; a sample is shown apart", row === "1 with every check proven; 1 sampled (not proven)", row);
  // rc4 R7: blocked-only exits 3, a failure exits 1.
  const base = { checkMismatches: [], mutationChecks: null };
  check("exit code: blocked only is 3, a failure is 1, all green is 0", verifyExitCode({ ...base, run: { failed: 0, blocked: 1 } }, { runOk: false }) === 3 && verifyExitCode({ ...base, run: { failed: 1, blocked: 1 } }, { runOk: false }) === 1 && verifyExitCode({ ...base, run: { failed: 0, blocked: 0 } }, { runOk: true }) === 0 && verifyExitCode({ ...base, run: null }, { typecheck: false, runOk: null }) === 1);
  check("exit code: a failed stability repetition or an inconclusive mutant is 1 (H5)", verifyExitCode({ ...base, run: { failed: 0, blocked: 0 }, stability: { tests: 3, failed: 1 } }, { runOk: true }) === 1 && verifyExitCode({ ...base, run: { failed: 0, blocked: 0 }, mutationChecks: { survived: 0, inconclusive: 1 } }, { runOk: true }) === 1);
}
{
  // rc4 R3: build evidence is kept in its own file and included by report; without it, report says Missing.
  const t2p = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "plugins", "test-port", "scripts", "t2p.mjs");
  const dir = mk("t2p-unit-");
  mkdirSync(join(dir, "migration"), { recursive: true });
  const ledger = { version: 2, tests: { k: { key: "k", name: "T", status: "generated", file: "tests/a.spec.ts", gates: {} } }, compare: { maxDaysApart: 3 } };
  writeFileSync(join(dir, "migration", "ledger.json"), JSON.stringify(ledger));
  execFileSync(process.execPath, [t2p, "report", "--target", dir], { stdio: "pipe" });
  const r1 = readFileSync(join(dir, "migration", "report.md"), "utf8");
  writeFileSync(join(dir, "migration", "build-evidence.md"), "# Build evidence\n\nRule versions unchanged since 2026-11-07.\n");
  execFileSync(process.execPath, [t2p, "report", "--target", dir], { stdio: "pipe" });
  const r2 = readFileSync(join(dir, "migration", "report.md"), "utf8");
  check("report: build evidence Missing when runs are days apart, included when recorded", /## Build evidence[\s\S]*\*\*Missing\.\*\* .*3 days apart/.test(r1) && /Rule versions unchanged since 2026-11-07/.test(r2) && !/Missing\./.test(r2), r1.slice(0, 300));
}
check("bdd: Tosca names become readable labels", label("requestedAmount") === "Requested amount" && label("APP_DateOfBirth") === "Date of birth" && label("NetMonthlyIncome") === "Net monthly income" && label("CaseID") === "Case ID", [label("requestedAmount"), label("APP_DateOfBirth"), label("NetMonthlyIncome"), label("CaseID")].join(" / "));
{
  // M6: scripts copied from the Pega layer keep their shebang on line 1 (the header used to break them).
  const dir = mk("t2p-unit-");
  writeProject(dir, { files: {}, ledgerTests: [], gen: { layered: true, pega: true } }, { files: {} }, {});
  const heads = ["scripts/scan-secrets.mjs", "scripts/check-ci.mjs"].map((f) => readFileSync(join(dir, f), "utf8").split("\n")[0]);
  check("pega layer: generated scripts start with their shebang", heads.every((h) => h === "#!/usr/bin/env node"), heads.join(" / "));
  // M6: CI templates carry the stages, the positive control, the shard slice and the pinned image.
  const gh = ciFiles({ provider: "github-actions", vars: ["PEGA_PASSWORD_X_1"], env: "lab", pega: true, bdd: false, playwrightVersion: "1.65.0" });
  const az = ciFiles({ provider: "azure-devops", vars: ["PEGA_PASSWORD_X_1"], env: "lab", pega: true, bdd: true, playwrightVersion: "1.65.0" });
  const w = gh.find((f) => f.path === ".github/workflows/e2e.yml").text, a = az.find((f) => f.path === "azure-pipelines.yml").text;
  check("ci: both providers - self-test, check, contract, shard slice, blob merge, secret scan, pinned image, docs", [w, a].every((t) => /scan-secrets -- --self-test/.test(t) && /npm run check/.test(t) && /npm run contract/.test(t) && /T2P_SHARD/.test(t) && /merge-reports/.test(t) && /scan-secrets -- playwright-report/.test(t) && /mcr\.microsoft\.com\/playwright:v1\.65\.0-noble/.test(t) && /PEGA_PASSWORD_X_1/.test(t)) && /--only-changed/.test(w) && !/--only-changed/.test(a) && gh.some((f) => f.path === ".github/dependabot.yml") && az.some((f) => f.path === "docs/ci.md"));
  // H6: an artifact is published only after a clean secret scan; nothing is uploaded on always().
  const ghUploads = [...w.matchAll(/- uses: actions\/upload-artifact@v4\n\s+if: ([^\n]+)/g)].map((m) => m[1]);
  const azPublish = [...a.matchAll(/- (?:publish: [^\n]+\n[^\n]*\n|task: PublishTestResults@2\n)\s+condition: ([^\n]+)/g)].map((m) => m[1]);
  check("ci: artifacts are published only when the secret scan is clean (H6)", ghUploads.length === 2 && ghUploads.every((c) => /steps\.scan\.outcome == 'success'/.test(c)) && azPublish.length === 3 && azPublish.every((c) => /secretScanClean/.test(c)) && (a.match(/setvariable variable=secretScanClean\]true/g) ?? []).length === 2, JSON.stringify({ ghUploads, azPublish }));
}
// rc8 (S1, S2): business phrases for Tosca regex shapes; dates in words that convert back exactly.
check("bdd: regex shapes become business phrases, unknown shapes stay generic", regexShape("^\\p{Pd}", "u")?.text === "is empty" && regexShape("^(?!\\p{Pd}).+", "u")?.text === "is not empty" && regexShape("^(?!Declined$).+", "u")?.param === "Declined" && regexShape("^\\D*110\\.80", "u")?.param === "110.80" && regexShape("^\\D*(?!0\\.00)\\d[\\d,]*\\.\\d{2}", "u")?.text === "shows an amount other than {string}" && regexShape("^Credit Officer", "u")?.text === "starts with {string}" && regexShape("^a.*b", "u") === null);
check("bdd: Tosca dates in words round-trip exactly; other values unchanged", ["{DATE[][-35y][MM/dd/yyyy]}", "{DATE[][-18y+1d][MM/dd/yyyy]}", "{DATE[][][dd.MM.yyyy]}", "{DATE[][5d][x]}", "3000.00"].every((d) => fromWords(toWords(d)) === d) && toWords("{DATE[][-18y+1d][MM/dd/yyyy]}") === "today minus 18 years plus 1 day (format MM/dd/yyyy)");
// M9: a step password next to a user name uses the persona account with that user; a name that promises a negative
// outcome without a negative check gets a review note; blocked causes read as plain words.
{
  const mod = { id: "M", name: "Login", nodePath: "/M", type: "XModule", props: { Engine: "Html" }, engine: "Html", attrs: {
    U: { id: "U", name: "User name", props: { Id: "u", Tag: "INPUT" }, interfaceType: "TextBox" },
    P: { id: "P", name: "Password", props: { Id: "p", Tag: "INPUT" }, interfaceType: "TextBox" },
    E: { id: "E", name: "Welcome", props: { Id: "w", Tag: "P" } } } };
  const v = (id, attrId, name, value, actionMode = "Input") => ({ id, name, attrId, actionMode, value, dataType: "String", operator: null, property: null, condition: null, disabled: false, children: [] });
  const test = (id, name, check) => ({ id, name, nodePath: `/T/${name}`, key: `tosca:tc:${id}`, workState: "COMPLETED", manual: false, isTemplate: false, disabled: false, template: null, unresolved: [], ownTcps: {}, configs: [], sourceHash: id,
    steps: [{ kind: "step", id: `${id}-s`, name: "Sign in", moduleId: "M", moduleMissing: false, condition: null, repetition: null, disabled: false, values: [v(`${id}-1`, "U", "User name", "{CP[User]}"), v(`${id}-2`, "P", "Password", "<t2p:secret>"), v(`${id}-3`, "E", "Welcome", check, "Verify")] }] });
  const model = { format: 1, snapshot: null, modules: { M: mod }, blocks: {}, configs: [], unresolved: [],
    tests: [test("T1", "Login with invalid password", "Welcome, *"), test("T2", "Login with wrong password shows an error", "Invalid credentials"), test("T3", "Login as loan officer", "Welcome, *")] };
  const built = buildProject(model, { layered: true });
  const all = Object.entries(built.files).filter(([k]) => /\.ts$/.test(k)).map(([, x]) => x).join("\n");
  check("step password next to a user name: falls back to the persona account with that user", /t2p\.secret\("Password", \{ user: t2p\.v\("\{CP\[User\]\}"\) \}\)/.test(all), all.slice(0, 300));
  const runtime = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "plugins", "test-port", "templates", "project", "t2p", "runtime.ts"), "utf8");
  check("runtime: the step variable wins, then the account with that user name, else a plain error", /if \(v !== undefined\) return v;/.test(runtime) && /accountPassword\?\.\(opts\.user\)/.test(runtime) && /persona account with the user name of this step/.test(runtime) && !/\$\{opts\.user\}/.test(runtime));
  check("review note: a negative name without a negative check is flagged, a real negative test is not", /the name says "invalid"/i.test(negativeNameNote(model.tests[0], model) ?? "") && negativeNameNote(model.tests[1], model) === null && built.ledgerTests.find((t) => t.name === model.tests[0].name)?.review.some((r) => /none of its 1 Tosca check/.test(r)));
  // M9 review H2: the account password is used only as Tosca uses it.
  // H7 (review A 2026-11-17): the name alone decides; a negative name keeps its own value, whatever its checks say.
  check("a test whose name says it types a wrong password is tagged @t2p-negative; an ordinary sign-in is not", /Login with wrong password shows an error", \{ tag: \[[^\]]*"@t2p-negative"/.test(all) && /Login with invalid password", \{ tag: \[[^\]]*"@t2p-negative"/.test(all) && !/Login as loan officer", \{ tag: \[[^\]]*"@t2p-negative"/.test(all), all.match(/test\("Login[^\n]*/g)?.join(" | "));
  const lt = (n) => built.ledgerTests.find((t) => t.name === n);
  check("the account-password substitution is said as an assumption (review note and changes.md); a negative test is told it keeps its own value", lt("Login as loan officer")?.review.some((r) => /an assumption: the hidden value is not in the snapshot/.test(r)) && lt("Login as loan officer")?.changes.some((c) => /hidden Tosca password is replaced/.test(c)) && lt("Login with invalid password")?.review.some((r) => /types a wrong password on purpose: it keeps its own value \(T2P_SECRET_STEP_PASSWORD\)/.test(r)) && !lt("Login with invalid password")?.changes.some((c) => /hidden Tosca password is replaced/.test(c)) && !lt("Login with invalid password")?.review.some((r) => /the migration types the password of the persona account/.test(r)));
  const pj = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "plugins", "test-port", "scripts", "lib", "project.mjs"), "utf8");
  const sec = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "plugins", "test-port", "templates", "pega", "src", "config", "secrets.ts"), "utf8");
  check("the Pega fixture gives no account password to @t2p-negative tests, and only this worker's own account", /testInfo\.tags\.includes\('@t2p-negative'\) \? undefined/.test(pj) && /passwordForUser\(environment, user, testInfo\.parallelIndex\)/.test(pj) && /const index = accountIndex\(environment, workerIndex\);\s+for \(const pool of Object\.values\(environment\.personas\)\) \{\s+const a = pool\[index\];/.test(sec));
  // A change-password step (several hidden values) keeps its own step variables.
  const cp = { ...model, modules: { M: { ...mod, attrs: { ...mod.attrs, N: { id: "N", name: "New password", props: { Id: "n", Tag: "INPUT" }, interfaceType: "TextBox" } } } },
    tests: [{ ...test("T3", "Change password", "Welcome, *"), steps: [{ ...test("T3", "x", "y").steps[0], values: [v("T3-1", "U", "User name", "{CP[User]}"), v("T3-2", "P", "Password", "<t2p:secret>"), v("T3-4", "N", "New password", "<t2p:secret>")] }] }] };
  const cpAll = Object.entries(buildProject(cp, { layered: true }).files).filter(([k]) => /\.ts$/.test(k)).map(([, x]) => x).join("\n");
  check("a step with two hidden values (change password) never falls back to the account password", /t2p\.secret\("Password"\)/.test(cpAll) && !/\{ user: /.test(cpAll), cpAll.match(/t2p\.secret\([^)]*\)[^;]*/g)?.join(" | "));
}
// 1.0.4 (backlog item 20): Blueprint B named a business flow and its file after every Tosca name of the Gherkin step;
// long block names gave a 269-character file name, which Windows refuses (ENOENT). Names are now capped with a hash.
{
  const mod = { id: "M", name: "Form", nodePath: "/M", type: "XModule", props: { Engine: "Html" }, engine: "Html", attrs: {
    A: { id: "A", name: "Amount", props: { Id: "a", Tag: "INPUT" }, interfaceType: "TextBox" },
    R: { id: "R", name: "Result", props: { Id: "r", Tag: "P" } } } };
  const v = (id, attrId, name, value, actionMode = "Input") => ({ id, name, attrId, actionMode, value, dataType: "String", operator: null, property: null, condition: null, disabled: false, children: [] });
  const step = (id, name, values) => ({ kind: "step", id, name, moduleId: "M", moduleMissing: false, condition: null, repetition: null, disabled: false, values });
  const folder = (id, name, children) => ({ kind: "folder", id, name, condition: null, disabled: false, children });
  // Two long names per precondition: together far over 255 characters. Tests T1/T2 share theirs, T3 has three others that
  // start with the same 100 characters, so only the hash keeps the two flows apart.
  const LONG = (i) => `PEGA - Block - Open the loan request portal and make sure every precondition of step ${i} is satisfied for the officer persona before anything else runs`;
  const test = (id, name, amount, pre) => ({ id, name, nodePath: `/T/${name}`, key: `tosca:tc:${id}`, workState: "COMPLETED", manual: false, isTemplate: false, disabled: false, template: null, unresolved: [], ownTcps: {}, configs: [], sourceHash: id,
    steps: [folder(`${id}-p`, "Precondition", pre.map((n, i) => folder(`${id}-p${i}`, LONG(n), [step(`${id}-s${i}`, "Fill", [v(`${id}-v${i}`, "A", "Amount", String(n))])]))),
      folder(`${id}-x`, "Process", [step(`${id}-c`, "Fill", [v(`${id}-3`, "A", "Amount", amount)])]),
      folder(`${id}-v`, "Verify", [step(`${id}-d`, "Check", [v(`${id}-4`, "R", "Result", "OK", "Verify")])])] });
  const model = { format: 1, snapshot: null, modules: { M: mod }, blocks: {}, configs: [], unresolved: [],
    tests: [test("T1", "Loan - Submit - Small amount", "100", [1, 2]), test("T2", "Loan - Submit - Large amount", "900", [1, 2]), test("T3", "Loan - Submit - Other start", "500", [3, 4, 5])] };
  const opts = { layered: true, bdd: true, caseType: "Loan Request" };
  const built = buildProject(model, opts);
  const paths = Object.keys(built.files);
  const longest = Math.max(...paths.flatMap((p) => p.split("/").map((s) => s.length)));
  const givens = paths.filter((p) => /^src\/flows\/loan-request\/given-/.test(p));
  check("bdd: long Tosca names give flow file names under 100 characters (Windows limit 255)", longest < 100 && givens.length === 2 && LONG(1).length * 2 > 255, `${longest}: ${paths.filter((p) => p.split("/").some((s) => s.length >= 100)).join(", ")}`);
  check("bdd: capped names are the same on a rerun, so a regenerate rewrites the same files", JSON.stringify(Object.keys(buildProject(model, opts).files)) === JSON.stringify(paths) && JSON.stringify(Object.keys(buildProject({ ...model, tests: [...model.tests].reverse() }, opts).files).sort()) === JSON.stringify([...paths].sort()), paths.join(", "));
  const fns = givens.map((p) => /export async function (\w+)\(/.exec(built.files[p])?.[1]);
  const steps = built.files["steps/loan-request/given.steps.ts"] ?? "";
  check("bdd: capped flow names stay unique, short, and the step definitions import and call them", new Set(fns).size === 2 && fns.every((f) => f && f.length <= 81 && /_[0-9a-f]{8}$/.test(f) && steps.includes(`await ${f}(`)) && givens.every((p) => steps.includes(`from '../../${p.replace(/\.ts$/, "")}'`)), JSON.stringify({ fns, steps: steps.slice(0, 600) }));
  const dir = mk("t2p-unit-bdd-long-");
  for (const [rel, content] of Object.entries(built.files)) { mkdirSync(join(dir, dirname(rel)), { recursive: true }); writeFileSync(join(dir, rel), content); }
  const expanded = expandBdd(dir);
  check("bdd: every scenario step resolves to its definition and business flow on disk", expanded.length === 3 && expanded.every((s) => !s.missing.length && s.steps.filter((st) => st.keyword === "Given").every((st) => st.flow && fns.includes(st.flow.name))), JSON.stringify(expanded.map((s) => [s.name, s.missing, s.steps.map((st) => st.flow?.name ?? null)])));
}
{
  const out = execFileSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "..", "..", "plugins", "test-port", "scripts", "t2p.mjs"), "--help"], { encoding: "utf8" });
  check("t2p --help still lists report", /report/.test(out));
}
// M9 lab: a Tosca value marked origin takes the environment's origin (keeping Tosca's trailing slash); an ExecutionEntry
// override with another host keeps the mark; an unmarked value, or no environment origin, stays the Tosca value.
{
  const dir = mk("t2p-unit-origin-");
  writeFileSync(join(dir, "runtime.ts"), readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "plugins", "test-port", "templates", "project", "t2p", "runtime.ts"), "utf8"));
  writeFileSync(join(dir, "probe.ts"), `import { T2P } from './runtime.ts';
const tcps = { PEGA_Origin: { value: 'https://old.example.test/', type: 'String', origin: true }, Other: { value: 'https://other.example.test', type: 'String' } };
const env = new T2P('c', tcps, { waitOnTimeout: 1, environmentOrigin: 'https://new.example.test' });
const none = new T2P('c', tcps, { waitOnTimeout: 1 });
const out = [env.v('{CP[PEGA_Origin]}prweb/'), env.v('{CP[Other]}'), none.v('{CP[PEGA_Origin]}')];
env.useOverrides({ PEGA_Origin: { value: 'https://entry.example.test', type: 'String' } });
out.push(env.v('{CP[PEGA_Origin]}'));
console.log(JSON.stringify(out));
`);
  let got = "";
  try { got = execFileSync(process.execPath, ["--experimental-transform-types", "--no-warnings", join(dir, "probe.ts")], { encoding: "utf8" }).trim(); } catch (e) { got = String(e.stderr || e.message); }
  check("runtime: a value marked origin takes the environment's origin, others and no environment keep the Tosca value", got === JSON.stringify(["https://new.example.test/prweb/", "https://other.example.test", "https://old.example.test/", "https://new.example.test"]), got);
}

console.log(`\n${results.filter(Boolean).length} passed, ${results.filter((x) => !x).length} failed`);
process.exit(results.every(Boolean) ? 0 : 1);
