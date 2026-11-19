#!/usr/bin/env node
// tosca-to-playwright CLI. Zero dependencies, Node 22+.
//   extract  --snapshot <dir> [--scope <id|nodePath>]... [--url http://localhost:46248/mcp] [--pace 50]
//   generate --snapshot <dir> --target <dir> [--playwright-version x.y.z]
//   verify   --target <dir> [--run] [--mutate <n>] [--grep <re>] [--project <name>]
//   results  --target <dir> --list <ExecutionList id|path>... [--url ...]   (on the Tosca machine; verdicts only)
//   compare  --target <dir> [--results <file>]
//   report   --target <dir> [--strict]
//   accept   --target <dir> --test <name> --reason <text> [--by <role>]
//   status   --target <dir>
//   doctor   [--json]                                   (environment, Commander port, route; detects, never asks)
//   analyse  --snapshot <dir> | --model <model.json> [--pega-facts <file>] --out <target>/migration
//   inventory --snapshot <dir> | --model <model.json> [--out <dir>]   (read-only scope inventory, offline)
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { McpClient } from "./lib/mcp.mjs";
import { extract } from "./lib/extract.mjs";
import { loadSnapshot, buildModel } from "./lib/model.mjs";
import { buildProject, writeProject } from "./lib/project.mjs";
import { readResults } from "./lib/results.mjs";
import { compare, compareMarkdown } from "./lib/compare.mjs";
import { bddStepAt } from "./lib/bdd.mjs";
import { detectTarget, profileMarkdown } from "./lib/target.mjs";
import { existingLayout, relocate } from "./lib/layout.mjs";
import { applyPatches } from "./lib/existing.mjs";
import { cfgSlug } from "./lib/project.mjs";
import { typecheck, lint, listTests, staticScan, recount, runTests, mutationCheck, mutateChecks, stepAtLine, proofLevels, terminalStatus, requiredVariables, BLOCKED, mutationRow, verifyExitCode, guardMutation, codeHash, closes } from "./lib/verify.mjs";
import { doctor, doctorMarkdown, resolveMcpUrl, checkMcpUrl } from "./lib/doctor.mjs";
import { inventory, inventoryMarkdown } from "./lib/inventory.mjs";
import { analyse, architectureMarkdown, fillBlueprint } from "./lib/analyse.mjs";
import { applyPlan } from "./lib/planapply.mjs";
import { dirname as pathDirname } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (name, def) => { const i = argv.indexOf(`--${name}`); return i > 0 ? argv[i + 1] : def; };
// The mutation budget: "full" (the plan's word) is "all"; any other value is a usage error, never a silent risk run.
{ const i = argv.indexOf("--mutate-checks"); if (i > 0) { const v = argv[i + 1]; if (v === "full") argv[i + 1] = "all"; else if (v !== "all" && v !== "risk") { console.error(`t2p: --mutate-checks takes all (or full) or risk, not "${v ?? ""}"`); process.exit(2); } } }
const opts = (name) => argv.flatMap((a, i) => (a === `--${name}` ? [argv[i + 1]] : []));
const flag = (name) => argv.includes(`--${name}`);
const die = (m, code = 2) => { console.error(`t2p: ${m}`); process.exit(code); };

const ledgerPath = (t) => join(t, "migration", "ledger.json");
const loadLedger = (t) => (existsSync(ledgerPath(t)) ? JSON.parse(readFileSync(ledgerPath(t), "utf8")) : { version: 1, files: {}, tests: {} });
const saveLedger = (t, l) => { mkdirSync(join(t, "migration"), { recursive: true }); writeFileSync(ledgerPath(t), JSON.stringify(l, null, 1)); };

const HELP = {
  doctor: "t2p doctor [--json]\n  Detects the route (R1 same machine, R2 snapshot, R3 remote), Commander's MCP port, token presence, Node, registry, proxy, browsers. Asks nothing.",
  extract: "t2p extract --snapshot <dir> [--scope <id|path>]... [--url <mcp url>] [--allow-insecure] [--pace 50]\n  Reads a Tosca scope read-only into a resumable snapshot folder (run on the Tosca machine; rerun the same command to resume).",
  inventory: "t2p inventory --snapshot <dir> | --model <model.json> [--out <dir>]\n  Counts, test types, platform, failure settings, TCP gaps, construct coverage, estimate.",
  analyse: "t2p analyse --snapshot <dir> | --model <model.json> [--pega-facts <file>] --out <target>/migration\n  architecture.md/json, blueprints A and B, decision per TestCase, level debt, proposed structure (= what generate writes).",
  generate: "t2p generate --snapshot <dir> | --model <model.json> --target <dir> [--layout layered|bdd] [--analysis <architecture.json>] [--plan <plan.json>] (default: the target's migration/architecture.json and migration/plan.json) [--platform pega-constellation|web] [--playwright-version x.y.z] [--apply-patches] [--accept-version] [--allow-incomplete] [--allow-inconsistent]\n  Without --layout: with --plan the plan's architecture (A layered, B bdd), without a plan the flat 0.2.1 layout. An existing Playwright project needs detect-target first; --apply-patches applies its patches at once (only on the user's yes); --accept-version generates below the 1.44 floor (not proven).\n  Writes the project; layered (Blueprint A) = screens, flows, data modules, area specs on the Pega layer; bdd (Blueprint B) = A plus Gherkin features, step definitions and business flows (playwright-bdd). The plan's architecture B selects bdd. plan.json: see references/decisions.md.",
  "detect-target": "t2p detect-target --target <dir> [--probe]\n  Static profile of an existing Playwright project (runner, config, testDir, testIdAttribute, POM/fixture/flow style, BDD, env and data loaders, lint, tsconfig, CI, reporters, Pega helpers, monorepo) with evidence and confidence; conflicts and advice. --probe also runs --list (output in a temp folder). Writes migration/target-profile.md/json.",
  "apply-patches": "t2p apply-patches --target <dir>\n  Applies the patches generate wrote to migration/patches (the project's config, package.json, .gitignore), only where the file is unchanged since.",
  verify: "t2p verify --target <dir> [--run] [--stability <n>] [--mutate-checks all|full|risk] [--project <name>] [--grep <regex>] [--mutate <n>]\n  --grep limits the run, the mutants and the summary to matching tests; --mutate <n> is the 0.2.1 one-mutant-per-file check. L1 types, lint (when the project has an ESLint config), list; L2 recount, L3 mutation per check, L4 stability; names missing variables first.\n  --resume skips tests whose every check is already proven on the current code (a long run that was stopped continues; the ledger is saved after every test).\n  Exit codes: 0 all proven so far; 1 something failed (types, lint, a check count, a test, a failed stability repetition, a surviving or inconclusive mutant) or the type-check or listing could not run; 3 nothing failed but tests are blocked by a missing variable; 2 usage error.",
  results: "t2p results --target <dir> --list <ExecutionList id|path>... [--out <file>] [--url <mcp url>] [--allow-insecure] [--pace 50]\n  On the Tosca machine: reads verdicts and failed step names only. Copy the file to the target and run compare --results <file>. A remote MCP address must use https (the Tosca token travels with every call); --allow-insecure accepts plain http on a trusted network.",
  model: "t2p model --snapshot <dir>\n  Prints the model's counts (tests, modules, blocks, configurations, unresolved) without generating. generate writes migration/model.json, reusable with --model.",
  status: "t2p status --target <dir>\n  The same as report, printed only (report.md is not written).",
  compare: "t2p compare --target <dir> [--results <file>] [--build-evidence <file or text>] [--strict]\n  L5/L6: each TestCase against its latest Tosca run; equivalence.md. L5 closes only with build evidence for that Tosca session (--build-evidence appends to migration/build-evidence.md, kept) and, when the plan sets parityRuns, the same verdict in that many Tosca sessions. --strict: exit 1 when any verdict differs.",
  report: "t2p report --target <dir> [--strict]\n  report.md: proof levels, closed/open, review notes with actions. --strict: exit 1 while anything is open or different (a cut-over gate for CI).",
  accept: "t2p accept --target <dir> --test <name> --reason <text> [--by <role>]\n  Records an owner's acceptance of an open test, with its reason, on the current code (a code change voids it). The report lists every acceptance. Never edit migration/ledger.json by hand.",
};

async function main() {
  if (flag("help") || flag("h")) { console.log(HELP[cmd] ?? `t2p <${Object.keys(HELP).join("|")}> --help`); return; }
  if (cmd === "extract") {
    const snapshot = resolve(opt("snapshot") ?? die("--snapshot <dir> is required"));
    const url = await resolveMcpUrl(opt("url"), { allowInsecure: flag("allow-insecure") }).catch((e) => die(e.message));
    const token = process.env.MCP_LOCAL_AUTH_TOKEN;
    if (!token) die("MCP_LOCAL_AUTH_TOKEN is not set in this shell (the Tosca MCP add-in's token); the value is read from the environment only", 1);
    const client = new McpClient({ url, token, paceMs: Number(opt("pace", "50")) });
    const snap = await extract({ client, out: snapshot, scope: opts("scope"), log: (m) => console.log(m), maxObjects: Number(opt("max-objects", "200000")) });
    console.log(JSON.stringify({ objects: snap.objects, consistent: snap.consistent, calls: snap.calls, contentHash: snap.contentHash }, null, 1));
    if (!snap.consistent) console.log("t2p: TestCase counts changed during extraction; run extract again into a new folder before generating.");
    return;
  }
  if (cmd === "model") {
    const snapshot = resolve(opt("snapshot") ?? die("--snapshot <dir> is required"));
    const model = buildModel(loadSnapshot(snapshot));
    console.log(JSON.stringify({ tests: model.tests.length, modules: Object.keys(model.modules).length, blocks: Object.keys(model.blocks).length, configs: model.configs.length, unresolved: model.unresolved.length }, null, 1));
    return;
  }
  if (cmd === "detect-target") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    const profile = detectTarget(target, { probe: flag("probe") });
    mkdirSync(join(target, "migration"), { recursive: true });
    writeFileSync(join(target, "migration", "target-profile.json"), JSON.stringify(profile, null, 1));
    writeFileSync(join(target, "migration", "target-profile.md"), profileMarkdown(profile));
    console.log(JSON.stringify({ playwright: profile.playwright, runner: profile.findings.runner?.value ?? null, testDir: profile.findings.testDir?.value ?? null, conflicts: profile.conflicts.map((c) => `${c.topic}: ${c.issue}`), advice: profile.advice.map((a) => a.advice), layout: profile.layout, file: join(target, "migration", "target-profile.md") }, null, 1));
    return;
  }
  if (cmd === "apply-patches") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    console.log(JSON.stringify(applyPatches(target), null, 1));
    return;
  }
  if (cmd === "generate") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    // M7: an existing Playwright project is analysed first (detect-target); generation then follows its layout.
    const profileFile = join(target, "migration", "target-profile.json");
    const profile = existsSync(profileFile) ? JSON.parse(readFileSync(profileFile, "utf8")) : null;
    const looksExisting = existsSync(join(target, "package.json")) && /"@playwright\/test"/.test(readFileSync(join(target, "package.json"), "utf8")) && !existsSync(ledgerPath(target));
    if (looksExisting && !profile) die("the target is an existing Playwright project: run t2p detect-target --target <dir> first, review migration/target-profile.md, then generate", 1);
    const below = profile?.conflicts?.find((c) => c.topic === "version");
    if (below && !flag("accept-version")) die(`${below.issue}. Apply the upgrade patch first, or pass --accept-version to generate anyway (not proven below the floor)`, 1);
    const existingL = profile?.playwright && (looksExisting || loadLedger(target).layout?.existing) ? { ...(loadLedger(target).layout ?? {}), ...existingLayout(profile) } : null;
    // --model: a model.json written by an earlier generate (no snapshot needed; same model, same output).
    const snap = opt("model") ? { snapshot: { contentHash: "model", consistent: true }, fromModel: JSON.parse(readFileSync(resolve(opt("model")), "utf8")) } : loadSnapshot(resolve(opt("snapshot") ?? die("--snapshot <dir> or --model <model.json> is required")));
    if (!snap.snapshot && !flag("allow-incomplete")) die("the snapshot is incomplete (no snapshot.json: the extraction did not finish); run extract again into the same folder to resume it", 1);
    if (snap.snapshot && snap.snapshot.consistent === false && !flag("allow-inconsistent")) die("the snapshot is not consistent (TestCases changed during extraction); extract again or pass --allow-inconsistent", 1);
    const model = snap.fromModel ?? buildModel(snap);
    mkdirSync(join(target, "migration"), { recursive: true });
    writeFileSync(join(target, "migration", "model.json"), JSON.stringify(model, null, 1));
    const ledger = loadLedger(target);
    // Owner decisions from the plan phase: assignConfig { <TestCase id>: <ExecutionList id> } for TestCases Tosca never runs.
    // A re-run without --plan or --analysis keeps the decisions the project was generated with (migration/plan.json,
    // migration/architecture.json): without them the layout, the Pega layer and the proof of every test would be lost.
    const planFile = opt("plan") ? resolve(opt("plan")) : existsSync(join(target, "migration", "plan.json")) ? join(target, "migration", "plan.json") : null;
    const analysisFile = opt("analysis") ? resolve(opt("analysis")) : existsSync(join(target, "migration", "architecture.json")) ? join(target, "migration", "architecture.json") : null;
    const plan = planFile ? JSON.parse(readFileSync(planFile, "utf8")) : {};
    // Blueprint B (BDD on A): --layout bdd, or the plan's architecture decision B.
    const planArch = String(plan.architecture ?? plan.decisions?.find((d) => /^architecture$/i.test(d.decision))?.value ?? "");
    // Without --layout, a plan means the 0.3.0 layouts: B when the plan says so, else A (layered). No plan: flat 0.2.1.
    const layout = opt("layout") ?? (planFile ? (/^B\b/i.test(planArch) ? "bdd" : "layered") : "flat");
    if (!["flat", "layered", "bdd"].includes(layout)) die(`--layout must be layered or bdd (got ${layout})`);
    const bdd = layout === "bdd";
    const layered = layout === "layered" || bdd;
    const assigned = [];
    for (const [tid, cid] of Object.entries(plan.assignConfig ?? {})) {
      const t = model.tests.find((x) => x.id === tid);
      if (t && model.configs.some((c) => c.id === cid) && !t.configs.length) { t.configs = [{ configId: cid, entryId: null, entryOverrides: {} }]; assigned.push(`${t.name}: runs with configuration "${model.configs.find((c) => c.id === cid).name}" (owner decision; in this snapshot the TestCase is in no Tosca ExecutionList)`); }
    }
    const arch = analysisFile ? JSON.parse(readFileSync(analysisFile, "utf8")) : null;
    const decisionsById = arch ? Object.fromEntries(arch.decisions.map((d) => [d.id, d])) : {};
    for (const id of plan.exclude ?? []) decisionsById[id] = { ...(decisionsById[id] ?? { id }), decision: "Exclude", reason: "excluded in the plan (owner decision)" };
    for (const id of plan.include ?? []) if (decisionsById[id]) decisionsById[id] = { ...decisionsById[id], decision: "Move", reason: "included in the plan (owner decision)" };
    const built = buildProject(model, { playwrightVersion: opt("playwright-version"), layered, platform: opt("platform") ?? arch?.platform?.value, caseType: arch?.platform?.caseTypes?.[0], bdd, blockRoles: Object.fromEntries((arch?.blocks ?? []).map((b) => [b.id, b.role])), decisions: arch || plan.exclude?.length || plan.include?.length ? decisionsById : undefined });
    if (existingL && !layered) die("an existing project takes the layered (A) or bdd (B) layout: pass --layout layered|bdd or a plan", 1);
    const { report, fileHashes, existing, upgrade } = writeProject(target, built, ledger, { playwrightVersion: opt("playwright-version"), layout: existingL, profile, applyPatches: flag("apply-patches") });
    // In an existing project the test files moved with the layout: the ledger names where they are now.
    if (existingL) for (const t of built.ledgerTests) if (t.file) t.file = relocate(t.file, existingL);
    // S6 (rc7 re-check): the decision and level debt must be on the entries before the ledger is built from them,
    // or --mutate-checks risk never mutates every check of a test with level debt.
    for (const t of built.ledgerTests) { const d = arch?.decisions?.find((x) => x.id === t.sourceId); if (d) { t.decision = d.decision; t.levelDebt = d.levelDebt ? d.levelDebt.rules : null; } }
    const tests = {};
    const seenKeys = new Set();
    for (const t of built.ledgerTests) {
      if (seenKeys.has(t.key)) die(`duplicate source key ${t.key}; refusing to write a ledger with duplicates`, 1);
      seenKeys.add(t.key);
      const old = ledger.tests[t.key];
      tests[t.key] = old && old.sourceHash === t.sourceHash && old.file === t.file ? { ...t, gates: old.gates ?? {}, ...(old.toscaHistory ? { toscaHistory: old.toscaHistory } : {}) } : { ...t, gates: {}, ...(old ? { previousSourceHash: old.sourceHash } : {}) };
    }
    for (const [k, old] of Object.entries(ledger.tests)) if (!tests[k]) tests[k] = { ...old, status: "source-removed", gates: old.gates ?? {} };
    const next = { version: 2, ...(existingL ? { layout: { ...existingL, projects: existing?.projectNames ?? null, workersFlag: !!existing?.workersFlag } } : {}), snapshotHash: snap.snapshot?.contentHash ?? null, workspace: snap.snapshot?.workspace ?? model.snapshot?.workspace ?? null, generatedAt: new Date().toISOString(), files: Object.fromEntries(Object.entries({ ...ledger.files, ...fileHashes }).filter(([k]) => !upgrade?.retired?.includes(k))), tests };
    saveLedger(target, next);
    if (layered) {
      // changes.md: every departure from the Tosca structure, with the number of TestCases it applies to.
      const counts = new Map();
      for (const t of built.ledgerTests) for (const c of t.changes ?? []) counts.set(c, (counts.get(c) ?? 0) + 1);
      for (const c of assigned) counts.set(c, 1);
      const covered = built.ledgerTests.filter((t) => t.status === "covered");
      const md = ["# Structural changes against Tosca", "", "Each line is a departure from the Tosca structure made by the layered generation, with the number of TestCases it applies to. Moved checks are counted where they now run (ledger: movedChecks, movedTo).", "",
        "Where moved checks run now:",
        "- gate setup project: Pega ping must answer HTTP 200 within the gate budget;",
        "- signIn (Pega layer): persona configured, login page loaded, login accepted, portal navigation visible, signed in as the configured operator (Account - <label>).", "",
        "| Change | TestCases |", "|---|---|", ...[...counts].sort((x, y) => y[1] - x[1]).map(([c, n]) => `| ${c.replace(/\|/g, "/")} | ${n} |`), "",
        ...(covered.length ? ["Covered entirely by the Pega layer (no spec test):", ...covered.map((t) => `- ${t.name}: ${t.coveredBy}`), ""] : [])];
      writeFileSync(join(target, "migration", "changes.md"), md.join("\n"));
    }
    const changed = built.ledgerTests.filter((t) => ledger.tests[t.key] && ledger.tests[t.key].sourceHash !== t.sourceHash).length;
    const planResult = layered ? applyPlan(target, plan, { pega: built.gen.pega, newFiles: report.newFiles, layout: existingL, configs: model.configs, originTcps: built.gen.originTcps }) : { applied: [], recorded: [] };
    const st = (s) => built.ledgerTests.filter((t) => s(t)).length;
    const scope = { inScope: built.ledgerTests.length, generated: st((t) => t.file), coveredByLayer: st((t) => t.status === "covered"), templateDefinitions: st((t) => t.status === "not-migrated:template-definition"), notMoved: st((t) => /^not-migrated:(?!template)/.test(t.status)) };
    console.log(JSON.stringify({ scope, plan: planResult, ...(existing ? { existingProject: { layout: { src: existingL.srcRoot, tests: existingL.testsRoot }, patches: existing.patches, applied: existing.applied, notes: existing.notes, next: existing.applied ? "patches applied" : "review migration/patches/*.diff, then run t2p apply-patches --target <dir> (only on yes)" } } : {}), ...(upgrade ? { upgradeFrom021: { retired: upgrade.retired.length, retiredTo: "migration/retired-0.2.1/", changedByTeam: upgrade.changedByTeam, keptConfig: upgrade.keptConfig, next: upgrade.changedByTeam.length || upgrade.keptConfig.length ? "carry the team's changes in these files over by hand, then move them to migration/retired-0.2.1/" : "nothing left from 0.2.1" } } : {}), tests: built.ledgerTests.length, newFiles: report.newFiles.length, updated: report.written.length, unchanged: report.unchanged.length, keptUserVersion: report.keptUserVersion, changedSources: changed, unresolvedTests: built.ledgerTests.filter((t) => t.unresolved.length).length }, null, 1));
    return;
  }
  if (cmd === "verify") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    // Undo a stopped earlier run first: a left-over mutant must never reach the type-check, the list or the run.
    try { guardMutation(target); } catch (e) { die(e.message); }
    const ledger = loadLedger(target);
    const list = Object.values(ledger.tests);
    // The code each test's proof stands on, read from disk now: gates recorded on other code no longer count (H3).
    for (const t of list) if (t.file) t.codeHash = codeHash(target, t, ledger);
    const tc = typecheck(target, { tsc: opt("tsc") });
    const ls = listTests(target, { playwright: opt("playwright") });
    const lt = lint(target);
    const scan = staticScan(target);
    const counts = recount(target, list);
    for (const t of list) {
      if (!t.file) continue;
      t.gates ||= {};
      t.gates.typecheck = tc.ok;
      t.gates.lint = lt.ok;
      t.gates.listed = ls.ok;
      t.gates.recount = counts[t.key];
      // Checks moved to the gate project or the Pega sign-in are counted there (ledger movedChecks).
      const moved = t.movedChecks ?? 0;
      t.gates.checksMatch = t.toscaChecks != null && counts[t.key] != null && counts[t.key] + moved === t.toscaChecks && t.generatedChecks + moved === t.toscaChecks;
    }
    let run = null;
    // --grep selects tests for the run, the mutants and the summary alike (tests outside it keep their earlier results).
    const grepRe = opt("grep") ? new RegExp(opt("grep")) : null;
    const selected = (t) => !grepRe || grepRe.test(t.name);
    // Precheck before any run: name every variable the tests need that is not set (values are never read or shown).
    let missingVariables = [];
    {
      const envFile = process.env.DOTENV_PATH ?? join(target, ".env");
      const fromFile = existsSync(envFile) ? new Set(readFileSync(envFile, "utf8").split(/\r?\n/).map((l) => /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*\S/.exec(l)?.[1]).filter(Boolean)) : new Set();
      missingVariables = requiredVariables(target, process.env.TEST_ENV).filter((n) => !process.env[n] && !fromFile.has(n));
      if (missingVariables.length) console.error(`t2p: not set (tests that need them are reported as blocked): ${missingVariables.join(", ")}`);
    }
    // A long run prints nothing until it ends: say up front what runs and about how long.
    if (flag("run") || opt("stability") || opt("mutate-checks")) {
      // Minutes per test execution: this project's own last measurement, else the PLR lab's 0.25.
      const perExec = ledger.timing?.minPerExecution ?? 0.25;
      const withFile = list.filter((t) => t.file && selected(t));
      const n = withFile.length;
      const reps = Number(opt("stability") ?? 0);
      const repeats = (flag("run") ? 1 : 0) + reps;
      const b = opt("mutate-checks");
      const mutants = b ? withFile.filter((t) => t.status === "generated").reduce((a, t) => a + (b === "all" || t.levelDebt ? Math.max(1, t.generatedChecks ?? 1) : 1), 0) : 0;
      const how = [flag("run") ? "1 run" : null, reps ? `${reps} repetition${reps === 1 ? "" : "s"} (--stability ${reps})` : null].filter(Boolean).join(" + ");
      console.error(`t2p: running ${n} migrated test(s)${how ? `: ${how}` : ""}; about ${Math.max(1, Math.round(n * perExec * repeats))} min${b ? `, plus up to ${mutants} mutant(s) (${b === "all" ? "every check" : `risk: the last check of each test, every check of the ${withFile.filter((t) => t.status === "generated" && t.levelDebt).length} test(s) with level debt`}) for the tests that pass, about ${Math.max(1, Math.round(mutants * perExec))} min` : ""}${ledger.timing ? "" : " (estimate from the PLR lab; this project's own time is measured on this run)"}.`);
    }
    // Stability (L4): --stability <n> runs every test n times; every repetition must pass.
    if (opt("stability")) {
      const st = runTests(target, { playwright: opt("playwright"), grep: opt("grep"), project: opt("project"), repeat: Number(opt("stability")), phase: "stability" });
      for (const t of list) if (st.results[t.key]) {
        // A repetition blocked by configuration (a missing variable) is not a stability result: the test is blocked.
        if (st.results[t.key].every((r) => r.status !== "passed" && BLOCKED.test(r.error ?? ""))) { delete t.gates.stability; continue; }
        // A failed repetition keeps its error and Tosca step: Playwright clears its output on the next run.
        const failures = st.results[t.key].filter((r) => r.status !== "passed" && !BLOCKED.test(r.error ?? "")).map((r) => ({ status: r.status, error: r.error, failedStep: (r.flowFile ? stepAtLine(target, r.flowFile, r.flowLine) : null) ?? (/\.feature\.spec\.js$/.test(String(r.file ?? "")) ? bddStepAt(target, String(r.file), r.failedLine) : stepAtLine(target, String(r.file ?? ""), r.failedLine)), at: new Date().toISOString(), codeHash: t.codeHash }));
        t.gates.stability = { at: new Date().toISOString(), codeHash: t.codeHash, repeat: Number(opt("stability")), passed: !failures.length, runs: st.results[t.key].length, ...(failures.length ? { failures } : {}) };
        if (failures.length) t.stabilityHistory = [...(t.stabilityHistory ?? []), ...failures].slice(-20);
      }
    }
    if (flag("run")) {
      const t0 = Date.now();
      run = runTests(target, { playwright: opt("playwright"), grep: opt("grep"), project: opt("project"), phase: "run" });
      const executions = Object.values(run.results).flat().length;
      if (executions) ledger.timing = { minPerExecution: Math.round(((Date.now() - t0) / 60000 / executions) * 100) / 100, measuredAt: new Date().toISOString() };
      for (const t of list) if (run.results[t.key]) t.gates.run = { at: new Date().toISOString(), codeHash: t.codeHash, results: run.results[t.key].map((r) => ({ ...r, failedStep: r.status !== "passed" ? (r.flowFile ? stepAtLine(target, r.flowFile, r.flowLine) : null) ?? (/\.feature\.spec\.js$/.test(String(r.file ?? "")) ? bddStepAt(target, String(r.file), r.failedLine) : stepAtLine(target, String(r.file ?? ""), r.failedLine)) : null, blocked: r.status !== "passed" && BLOCKED.test(r.error ?? "") ? (/account\(s\) but worker|CI shards need/.test(r.error ?? "") ? "add persona accounts, or run with fewer workers or shards" : /(T2P_[A-Z0-9_]+|PEGA_[A-Z0-9_]+)/.exec(r.error ?? "")?.[1] ? `set ${/(T2P_[A-Z0-9_]+|PEGA_[A-Z0-9_]+)/.exec(r.error)[1]}` : "configuration") : null })) };
    }
    const mutate = Number(opt("mutate", "0"));
    const mutations = [];
    if (mutate > 0) {
      const candidates = list.filter((t) => t.file && selected(t) && t.status === "generated" && t.gates.run?.results?.every((r) => r.status === "passed"));
      const byFile = new Map();
      for (const t of candidates) if (!byFile.has(t.file)) byFile.set(t.file, t);
      for (const t of [...byFile.values()].slice(0, mutate)) {
        const m = mutationCheck(target, t, { playwright: opt("playwright"), project: opt("project") });
        t.gates.mutation = { at: new Date().toISOString(), ...m };
        mutations.push({ key: t.key, ...m });
      }
    }
    const budget = opt("mutate-checks");
    const l3 = [];
    if (budget) {
      for (const t of list.filter((x) => x.file && selected(x) && (!run || run.results[x.key]) && x.status === "generated" && x.gates.run?.codeHash === x.codeHash && x.gates.run?.results?.length && x.gates.run.results.every((r) => r.status === "passed"))) {
        // --resume: a test whose every check is already proven on this code is not mutated again.
        if (flag("resume") && proofLevels(t).L3 === "full") { console.error(`mutation: ${t.name}: already proven on this code (--resume)`); continue; }
        const m = mutateChecks(target, t, { playwright: opt("playwright"), project: opt("project"), budget });
        t.gates.mutationChecks = { at: new Date().toISOString(), codeHash: t.codeHash, ...m };
        l3.push({ test: t.name, ...m, survived: m.survived.length, inconclusive: m.inconclusive?.length ?? 0 });
        console.error(`mutation: ${t.name}: ${m.killed}/${m.mutated} killed${m.inconclusive?.length ? `, ${m.inconclusive.length} inconclusive (failed elsewhere)` : ""} (${m.total} checks in the migrated code, ${m.budget})`);
        saveLedger(target, ledger); // a stopped run keeps every finished test (M9)
      }
      rmSync(join(target, "migration", "runs", "mutants"), { recursive: true, force: true });
    }
    saveLedger(target, ledger);
    // Migrated tests (ledger) apart from framework, gate and other setup tests.
    const migratedRuns = run ? list.filter((t) => run.results[t.key] && t.gates?.run?.results?.length) : [];
    const mig = run ? { tests: migratedRuns.length, passed: migratedRuns.filter((t) => t.gates.run.results.every((r) => r.status === "passed")).length, blocked: migratedRuns.filter((t) => t.gates.run.results.some((r) => r.blocked)).map((t) => `${t.name} (${t.gates.run.results.find((r) => r.blocked).blocked})`), failed: migratedRuns.filter((t) => t.gates.run.results.some((r) => r.status !== "passed" && !r.blocked)).map((t) => t.name) } : null;
    const summary = { typecheck: tc.ok, lint: lt.ok, migrated: mig, missingVariables, listed: ls.ok ? ls.count : ls.ok, staticFindings: scan.length, checkMismatches: list.filter((t) => t.file && t.status === "generated" && !t.gates.checksMatch).map((t) => t.key), mutationChecks: budget ? { tests: l3.length, mutated: l3.reduce((a, x) => a + x.mutated, 0), killed: l3.reduce((a, x) => a + x.killed, 0), survived: l3.reduce((a, x) => a + x.survived, 0), inconclusive: l3.reduce((a, x) => a + x.inconclusive, 0) } : null, stability: opt("stability") ? (() => { const st = list.filter((t) => t.file && t.gates?.stability && t.gates.stability.codeHash === t.codeHash && selected(t)); return { tests: st.length, failed: st.filter((t) => !t.gates.stability.passed).length }; })() : null, run: run ? (() => { const all = Object.values(run.results).flat(); const blk = all.filter((r) => r.status !== "passed" && BLOCKED.test(r.error ?? "")).length; return { ok: run.ok, passed: all.filter((r) => r.status === "passed").length, failed: all.filter((r) => r.status !== "passed").length - blk, blocked: blk }; })() : null, mutations };
    writeFileSync(join(target, "migration", "verify.json"), JSON.stringify({ at: new Date().toISOString(), summary, typecheck: tc.out, list: ls.out, scan, run: run?.out ?? null }, null, 1));
    console.log(JSON.stringify(summary, null, 1));
    if (tc.ok === false) console.log(tc.out);
    if (lt.ok === false) console.log(lt.out);
    if (tc.ok === null || ls.ok === null) console.error(`t2p: ${tc.ok === null ? "the type-check" : "the test listing"} could not run: install the project's dependencies (npm ci) first`);
    if (lt.ok === null) console.error(`t2p: lint not run: ${lt.out}`);
    // CI must not read a failed verification as green. Exit 1: a failure. Exit 3: nothing failed, but tests are
    // blocked by configuration (a missing variable), so CI can tell a configuration gap from a regression.
    process.exitCode = verifyExitCode(summary, { typecheck: tc.ok, listed: ls.ok, runOk: run ? run.ok : null, lintOk: lt.ok });
    return;
  }
  if (cmd === "results") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    const lists = opts("list");
    if (!lists.length) die("--list <ExecutionList id or path> is required (repeatable)");
    const url = await resolveMcpUrl(opt("url"), { allowInsecure: flag("allow-insecure") }).catch((e) => die(e.message));
    const token = process.env.MCP_LOCAL_AUTH_TOKEN;
    if (!token) die("MCP_LOCAL_AUTH_TOKEN is not set in this shell (the Tosca MCP add-in's token); the value is read from the environment only", 1);
    const client = new McpClient({ url, token, paceMs: Number(opt("pace", "50")) });
    const res = await readResults({ client, listIds: lists });
    const file = resolve(opt("out", join(target, "migration", "tosca-results.json")));
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, JSON.stringify(res, null, 1));
    console.log(JSON.stringify({ file, lists: res.lists.map((l) => ({ list: l.listName ?? l.listId, rows: l.rows?.length ?? 0, error: l.error })), calls: res.calls }, null, 1));
    return;
  }
  if (cmd === "compare") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    const file = resolve(opt("results", join(target, "migration", "tosca-results.json")));
    if (!existsSync(file)) die(`no Tosca results at ${file}; run t2p results on the Tosca machine first`, 1);
    const res = JSON.parse(readFileSync(file, "utf8"));
    const ledger = loadLedger(target);
    // In an existing project the configuration projects carry the tosca- prefix.
    const cmp = compare(ledger, res, { slug: (name) => `${ledger.layout?.existing ? "tosca-" : ""}${cfgSlug({ name })}` });
    for (const t of Object.values(ledger.tests)) if (t.gates?.tosca) delete t.gates.tosca;
    // L5 needs the same build (M1): build evidence recorded for this Tosca session, now or in an earlier compare.
    const sessionsHere = [...new Set(cmp.flatMap((c) => (c.rows ?? []).map((r) => r.session ?? c.session)).filter(Boolean))];
    if (opt("build-evidence")) ledger.buildEvidenceSessions = [...new Set([...(ledger.buildEvidenceSessions ?? []), ...sessionsHere])];
    const confirmed = new Set(ledger.buildEvidenceSessions ?? []);
    // Parity window: the plan's parityRuns (default 1) Tosca sessions in a row must agree.
    const planFile = join(target, "migration", "plan.json");
    const required = Math.max(1, Number((existsSync(planFile) ? JSON.parse(readFileSync(planFile, "utf8")).parityRuns : null) ?? 1));
    for (const c of cmp) for (const r of c.rows ?? []) if (r.key && ledger.tests[r.key]) {
      const t = ledger.tests[r.key];
      // L6: where Tosca failed, Playwright must fail on the same Tosca step (last part of Tosca's step path).
      const pwStep = (t.gates?.run?.results ?? []).find((x) => x.status !== "passed")?.failedStep ?? null;
      const toscaStep = r.toscaFirstFailed ? String(r.toscaFirstFailed).split(" > ").pop() : null;
      const failedStepMatch = toscaStep && pwStep ? toscaStep === pwStep : null;
      // Parity window: one entry per Tosca session; a meaningful difference shows in the history.
      t.toscaHistory = [...(t.toscaHistory ?? []).filter((h) => h.session !== (r.session ?? c.session)), { session: r.session ?? c.session, match: r.match, at: res.readAt }];
      let agreeing = 0;
      for (const h of [...t.toscaHistory].reverse()) { if (h.match !== "same") break; agreeing++; }
      // The verdict compared is the run gate's: the comparison holds for the code that run used (H3).
      (t.gates ||= {}).tosca = { list: c.listName, session: r.session ?? c.session, toscaStart: r.toscaStart ?? null, tosca: r.tosca, playwright: r.playwright, match: r.match, toscaFailedStep: toscaStep, playwrightFailedStep: pwStep, failedStepMatch, retried: r.retried ?? false, codeHash: t.gates?.run?.codeHash ?? null, buildConfirmed: confirmed.has(r.session ?? c.session), window: { required, agreeing: Math.min(agreeing, required) } };
    }
    // Same-build evidence lives in its own file, which report includes and never overwrites.
    const ev = opt("build-evidence");
    if (ev) {
      const text = existsSync(resolve(ev)) ? readFileSync(resolve(ev), "utf8") : ev;
      const evFile = join(target, "migration", "build-evidence.md");
      const prev = existsSync(evFile) ? readFileSync(evFile, "utf8") : "# Build evidence (same application build for Tosca and Playwright)\n";
      writeFileSync(evFile, `${prev.trimEnd()}\n\n## ${new Date().toISOString()} (Tosca results read ${res.readAt ?? "?"})\n\n${text.trim()}\n`);
    }
    const days = cmp.flatMap((c) => c.rows ?? []).map((r) => (r.toscaStart && r.playwrightAt ? Math.round(Math.abs(Date.parse(r.toscaStart) - Date.parse(r.playwrightAt)) / 86_400_000) : null)).filter((d) => d != null);
    ledger.compare = { at: new Date().toISOString(), readAt: res.readAt ?? null, maxDaysApart: days.length ? Math.max(...days) : null };
    saveLedger(target, ledger);
    writeFileSync(join(target, "migration", "equivalence.md"), compareMarkdown(cmp, { readAt: res.readAt }));
    const n = (m) => cmp.flatMap((c) => c.rows ?? []).filter((r) => r.match === m).length;
    const all = cmp.flatMap((c) => c.rows ?? []).length;
    console.log(JSON.stringify({ lists: cmp.map((c) => ({ list: c.listName ?? c.list, session: c.session, error: c.error })), same: n("same"), different: n("different"), notComparable: all - n("same") - n("different"), buildConfirmed: sessionsHere.every((x) => confirmed.has(x)), file: join(target, "migration", "equivalence.md") }, null, 1));
    if (!sessionsHere.every((x) => confirmed.has(x))) console.error("t2p: no build evidence for this Tosca run: L5 stays open until you record it (t2p compare --results <file> --build-evidence <file or text>, for example the rule versions and their timestamps on both runs)");
    if (flag("strict") && n("different") > 0) process.exitCode = 1;
    return;
  }
  if (cmd === "report" || cmd === "status") {
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    const ledger = loadLedger(target);
    for (const t of Object.values(ledger.tests)) if (t.file) t.codeHash = codeHash(target, t, ledger);
    const evFile = join(target, "migration", "build-evidence.md");
    const md = report(ledger, existsSync(join(target, "migration", "verify.json")) ? JSON.parse(readFileSync(join(target, "migration", "verify.json"), "utf8")) : null, { buildEvidence: existsSync(evFile) ? readFileSync(evFile, "utf8") : null });
    if (cmd === "report") writeFileSync(join(target, "migration", "report.md"), md);
    console.log(md);
    // --strict: a cut-over gate. Exit 1 while a test is open or differs from Tosca (M8).
    if (flag("strict")) { const tests = Object.values(ledger.tests).filter((t) => t.status !== "source-removed"); if (tests.some((t) => /^open/.test(terminalStatus(t)) || t.gates?.tosca?.match === "different")) process.exitCode = 1; }
    return;
  }
  if (cmd === "accept") {
    // L7: an owner's acceptance of an open test, with its reason, on the current code (M3). Never a hand edit.
    const target = resolve(opt("target") ?? die("--target <dir> is required"));
    const name = opt("test") ?? die("--test <TestCase name> is required");
    const reason = opt("reason") ?? die("--reason <text> is required: the report shows it next to the test");
    const ledger = loadLedger(target);
    const t = Object.values(ledger.tests).find((x) => x.name === name) ?? die(`no test named "${name}" in the ledger`, 1);
    if (!t.file) die(`"${name}" has no generated test to accept`, 1);
    t.codeHash = codeHash(target, t, ledger);
    (t.gates ||= {}).accepted = { at: new Date().toISOString(), reason, by: opt("by") ?? null, codeHash: t.codeHash, openWas: terminalStatus({ ...t, gates: { ...t.gates, accepted: undefined } }) };
    saveLedger(target, ledger);
    console.log(JSON.stringify({ accepted: name, reason, by: opt("by") ?? null, wasOpen: t.gates.accepted.openWas }, null, 1));
    return;
  }
  if (cmd === "doctor") {
    const d = await doctor();
    console.log(flag("json") ? JSON.stringify(d, null, 1) : doctorMarkdown(d));
    return;
  }
  if (cmd === "inventory") {
    let model, objects;
    if (opt("model")) model = JSON.parse(readFileSync(resolve(opt("model")), "utf8"));
    else {
      const snap = loadSnapshot(resolve(opt("snapshot") ?? die("--snapshot <dir> or --model <model.json> is required")));
      model = buildModel(snap); objects = snap.objects;
    }
    const inv = inventory(model, { objects });
    const out = resolve(opt("out", opt("snapshot") ? join(resolve(opt("snapshot")), "inventory") : "inventory"));
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "inventory.json"), JSON.stringify(inv, null, 1));
    writeFileSync(join(out, "inventory.md"), inventoryMarkdown(inv));
    console.log(JSON.stringify({ out, testcases: inv.testcases.total, ready: inv.testcases.ready, platform: inv.platformGuess, constructs: inv.coverage.length, tcpGaps: inv.tcpGaps.length, sandbox: inv.testcases.sandboxOrPersonal.length }, null, 1));
    return;
  }
  if (cmd === "analyse") {
    let model, objects;
    if (opt("model")) model = JSON.parse(readFileSync(resolve(opt("model")), "utf8"));
    else {
      const snap = loadSnapshot(resolve(opt("snapshot") ?? die("--snapshot <dir> or --model <model.json> is required")));
      model = buildModel(snap); objects = snap.objects;
    }
    const pegaFacts = opt("pega-facts") ? JSON.parse(readFileSync(resolve(opt("pega-facts")), "utf8")) : undefined;
    const out = resolve(opt("out") ?? die("--out <folder> is required (the target's migration folder)"));
    // S13: when detect-target ran on this target, the proposed structure uses its layout.
    const profilePath = join(out, "target-profile.json");
    const tprofile = existsSync(profilePath) ? JSON.parse(readFileSync(profilePath, "utf8")) : null;
    const a = analyse(model, { objects, pegaFacts, layout: tprofile?.playwright ? existingLayout(tprofile) : null });
    mkdirSync(join(out, "blueprints"), { recursive: true });
    writeFileSync(join(out, "architecture.json"), JSON.stringify(a, null, 1));
    writeFileSync(join(out, "architecture.md"), architectureMarkdown(a));
    const bp = join(pathDirname(fileURLToPath(import.meta.url)), "..", "skills", "migrate", "references", "blueprints");
    for (const id of ["A", "B"]) writeFileSync(join(out, "blueprints", `${id}.md`), fillBlueprint(readFileSync(join(bp, `${id}.md`), "utf8"), a));
    const count = (d) => a.decisions.filter((x) => x.decision.startsWith(d)).length;
    console.log(JSON.stringify({ out, platform: a.platform.value, platformSource: a.platform.source, move: count("Move"), keep: count("Keep"), retire: count("Retire"), exclude: count("Exclude"), levelDebt: a.decisions.filter((d) => d.levelDebt).length, signals: a.signals.length, blueprint: a.blueprint.recommended }, null, 1));
    return;
  }
  die("usage: t2p <extract|model|generate|verify|results|compare|report|status|accept|doctor|inventory|analyse|detect-target|apply-patches> [options]");
}

export function report(ledger, verify, { buildEvidence = null } = {}) {
  const tests = Object.values(ledger.tests);
  const by = (f) => tests.filter(f);
  const ran = (t) => t.gates?.run?.results ?? [];
  const passedAll = (t) => ran(t).length > 0 && ran(t).every((r) => r.status === "passed");
  const migrated = by((t) => t.status === "generated" && t.gates?.typecheck && t.gates?.listed && t.gates?.checksMatch);
  const lines = [
    `# Migration report`, ``,
    `Workspace: ${ledger.workspace?.name ?? "?"} · snapshot ${String(ledger.snapshotHash ?? "?").slice(0, 12)} · generated ${ledger.generatedAt ?? "?"}`, ``,
    `| Stage | Tests |`, `|---|---|`,
    `| In scope (Tosca TestCases) | ${tests.filter((t) => t.status !== "source-removed").length} |`,
    `| Code generated | ${by((t) => t.file && t.status.startsWith("generated")).length} |`,
    `| Migrated: type-checks, listed, every Tosca check present | ${migrated.length} |`,
    `| Generated with unresolved steps (they fail on purpose until fixed) | ${by((t) => t.status === "generated:unresolved").length} |`,
    `| Not migrated: manual, disabled or template definition in Tosca | ${by((t) => t.status.startsWith("not-migrated")).length} |`,
    `| Executed against the application, all passed | ${by(passedAll).length} |`,
    `| Executed, failed | ${by((t) => ran(t).some((r) => r.status !== "passed" && !r.blocked)).length} |`,
    `| Blocked by configuration (a variable or parameter is missing; not a migration defect) | ${by((t) => ran(t).some((r) => r.blocked)).length} |`,
    `| Mutation check proved the assertions are live | ${mutationRow(tests)} |`,
    `| Same verdict as the latest Tosca run (t2p compare) | ${by((t) => t.gates?.tosca?.match === "same").length} (build confirmed: ${by((t) => t.gates?.tosca?.match === "same" && t.gates.tosca.buildConfirmed).length}) |`,
    `| Different verdict from the latest Tosca run | ${by((t) => t.gates?.tosca?.match === "different").length} |`,
    `| Source removed since the last run (files kept) | ${by((t) => t.status === "source-removed").length} |`, ``,
    `"Executed and passed" is not behaviour equivalence: that needs the same build and data on both sides and a comparison of the Tosca results.`, ``,
  ];
  // Failed repetitions (L4), with their error, kept across runs so that a one-off failure can be diagnosed.
  const unstable = by((t) => t.stabilityHistory?.length);
  if (unstable.length) { lines.push("## Failed repetitions (stability history)", ""); for (const t of unstable) for (const f of t.stabilityHistory.slice(-3)) lines.push(`- **${t.name}** ${f.at}: ${f.status}${f.failedStep ? ` at Tosca step "${f.failedStep}"` : ""}${f.error ? ` (${String(f.error).slice(0, 200)})` : ""}`); lines.push(""); }
  const unresolved = by((t) => t.unresolved?.length);
  if (unresolved.length) { lines.push(`## Unresolved (per test)`, ``); for (const t of unresolved) lines.push(`- **${t.name}** (${t.file}): ${t.unresolved.join("; ")}`); lines.push(""); }
  const mism = by((t) => t.status === "generated" && t.gates && t.gates.checksMatch === false);
  if (mism.length) { lines.push(`## Check-count mismatches (a Tosca check may be missing)`, ``); for (const t of mism) lines.push(`- **${t.name}**: Tosca ${t.toscaChecks}, generated ${t.generatedChecks}, on disk ${t.gates.recount}`); lines.push(""); }
  const failed = by((t) => ran(t).some((r) => r.status !== "passed" && !r.blocked));
  if (failed.length) { lines.push(`## Failed runs`, ``); for (const t of failed) for (const r of ran(t).filter((x) => x.status !== "passed" && !x.blocked)) lines.push(`- **${t.name}** [${r.project}]: ${r.status}${r.failedStep ? ` at Tosca step "${r.failedStep}"` : ""}${r.error ? ` (${r.error})` : ""}`); lines.push(""); }
  const blockedT = by((t) => ran(t).some((r) => r.blocked));
  if (blockedT.length) { lines.push(`## Blocked by configuration`, ``); for (const t of blockedT) lines.push(`- **${t.name}**: ${ran(t).find((r) => r.blocked).blocked}, then run it again.`); lines.push(""); }
  // Blocked causes in plain words: what the tests need, where the value goes, who has it. Never values.
function blockedAdvice(cause) {
  const vars = [...String(cause).matchAll(/\b([A-Z][A-Z0-9_]{3,})\b/g)].map((m) => m[1]);
  const accounts = vars.filter((v) => /^PEGA_(USER|PASSWORD)_/.test(v));
  const stepSecrets = vars.filter((v) => /^T2P_SECRET_STEP_/.test(v));
  const tcpSecrets = vars.filter((v) => /^T2P_SECRET_/.test(v) && !/^T2P_SECRET_STEP_/.test(v));
  const parts = [];
  if (/have the same user name/.test(String(cause))) return `two entries of a persona's account list are the same operator, and parallel runs would sign each other out: give the entry named in the cause (${vars.filter((v) => /USER/.test(v)).join(", ")}) its own test user in .env or the CI secret store. The person who owns the test accounts has the values; then run these tests again`;
  if (accounts.length) parts.push(`these tests sign in with an account the project does not have yet: put its user name and password in .env (${accounts.join(", ")}) or in the CI secret store`);
  if (stepSecrets.length) parts.push(`Tosca types a hidden password here: put it in .env (${stepSecrets.join(", ")}), or configure the persona account whose user Tosca types next to it`);
  if (tcpSecrets.length) parts.push(`a Tosca password parameter has no value yet: put it in .env (${tcpSecrets.join(", ")})`);
  if (!parts.length) parts.push("a setting these tests need is missing (named in the cause): set it in .env or the environment file");
  return `${parts.join("; ")}. The person who owns the test accounts has the values; then run these tests again`;
}

// One next step per cause (M7): what to run or decide, never "fix the check".
function nextStep(c) {
  if (/blocked/.test(c)) return blockedAdvice(c);
  if (/L3 (not run|sampled)/.test(c)) return "t2p verify --run --mutate-checks full (every check once)";
  if (/L3 inconclusive/.test(c)) return "a mutant failed in another step (environment, sign-in, timeout): check the environment, then t2p verify --run --mutate-checks full --grep <test>";
  if (/L3 failed/.test(c)) return "a check cannot fail (see Surviving mutants): fix the check so it tests the Tosca value";
  if (/L4 failed/.test(c)) return "read the stability history: fix the cause (the proof resets and runs again), or record why with t2p accept --reason";
  if (/L4 not run/.test(c)) return "t2p verify --run --stability 2";
  if (/L5 failed|L6 failed/.test(c)) return "compare the failed Tosca step with the migrated test (see Different from Tosca); correct the side that is wrong, or record why with t2p accept --reason";
  if (/build not confirmed/.test(c)) return "record that both runs used the same build: t2p compare --results <file> --build-evidence <file or text>";
  if (/Tosca runs/.test(c)) return "run the Tosca list again, then t2p results and t2p compare (the plan's parity window)";
  if (/L5 not run|L6 not run/.test(c)) return "t2p results on the Tosca machine, then t2p compare";
  return "investigate with the trace; fix the code, never the check";
}

// Same build is a precondition of L5: the evidence file is kept across report runs.
  const apart = ledger.compare?.maxDaysApart;
  if (buildEvidence) lines.push(`## Build evidence`, ``, `From \`migration/build-evidence.md\` (kept; add to it with \`t2p compare --build-evidence <file or text>\`):`, ``, buildEvidence.replace(/^# .*\n/, "").trim(), ``);
  else if (apart > 0) lines.push(`## Build evidence`, ``, `**Missing.** The Tosca and Playwright runs are up to ${apart} day${apart === 1 ? "" : "s"} apart, and nothing shows that the build stayed the same. Record it with \`t2p compare --results <file> --build-evidence <file or text>\` (for Pega: rule versions and their timestamps).`, ``);
  const diff = by((t) => t.gates?.tosca?.match === "different");
  if (diff.length) { lines.push(`## Different from Tosca`, ``); for (const t of diff) lines.push(`- **${t.name}** [${t.gates.tosca.list}]: Tosca ${t.gates.tosca.tosca}, Playwright ${t.gates.tosca.playwright}`); lines.push(""); }
  if (ledger.version >= 2) {
    lines.push("## Proof levels (never rounded up)", "", "| TestCase | L1 builds | L2 complete | L3 oracle | L4 stable | L5 parity | L6 failure parity | Status |", "|---|---|---|---|---|---|---|---|");
    const mark = (v) => (v === true ? "yes" : v === false ? "**no**" : v === null || v === undefined ? "–" : String(v));
    for (const t of tests.filter((x) => x.status !== "source-removed")) {
      const p = t.file ? proofLevels(t) : {};
      lines.push(`| ${t.name} | ${mark(p.L1)} | ${mark(p.L2)} | ${mark(p.L3)} | ${mark(p.L4)} | ${mark(p.L5)} | ${mark(p.L6)} | ${terminalStatus(t)} |`);
    }
    const closed = tests.filter((t) => !/^open/.test(terminalStatus(t)));
    // Open items by cause: one question or one fix per cause, not per test.
    const causes = new Map();
    for (const t of tests.filter((x) => /^open/.test(terminalStatus(x)))) {
      const st = terminalStatus(t);
      const cause = /blocked: (.+)\)$/.exec(st)?.[1] ? `blocked: ${/blocked: (.+)\)$/.exec(st)[1]}` : st.replace(/^open \((.*)\)$/, "$1").split(", ").filter((x) => !/L5 not run|L6 not run/.test(x) || !st.includes("L3")).join(", ");
      causes.set(cause, [...(causes.get(cause) ?? []), t.name]);
    }
    lines.push("", `Closed (no further proof needed): ${closed.length} of ${tests.length}. Open: ${tests.length - closed.length}. A slice is finished when nothing is open.`, "",
      "Status words: migrated = L1–L5 proven, and L6 where Tosca failed (n/a where Tosca passed: there is no failure to compare); accepted = an owner accepted the open test with a reason (listed below); covered = the Pega layer makes the checks (gate, sign-in); exclude/keep/retire = owner decisions; open (...) = what is still missing.", "",
      "Proof counts only on the code it ran against: a change to a test or to the shared code it uses (a hand fix, a plan change, a plugin upgrade) reopens L3–L5 for that test.", "",
      "See also: `plan.md` (decisions), `architecture.md` (level debt follow-up), `changes.md` (departures from Tosca).", "");
    if (causes.size) { lines.push("## Open items by cause", "", "| Cause | TestCases | Next step |", "|---|---|---|"); for (const [c, ts] of causes) lines.push(`| ${c} | ${ts.length} | ${nextStep(c)} |`); lines.push(""); }
    const acc = tests.filter((t) => t.file && proofLevels(t).L7);
    if (acc.length) { lines.push("## Accepted by the owner", ""); for (const t of acc) { const a = t.gates.accepted; lines.push(`- **${t.name}**: ${a.reason}${a.by ? ` (${a.by})` : ""}, ${a.at.slice(0, 10)}; it was ${a.openWas}`); } lines.push(""); }
    const incon = tests.filter((t) => t.gates?.mutationChecks?.inconclusive?.length);
    if (incon.length) { lines.push("## Inconclusive mutants (failed in another step, twice)", ""); for (const t of incon) for (const x of t.gates.mutationChecks.inconclusive) lines.push(`- **${t.name}**: ${x.how}: \`${x.statement}\`${x.error ? ` (${x.error})` : ""}`); lines.push(""); }
    const unreached = tests.filter((t) => t.gates?.mutationChecks?.notReached?.length);
    if (unreached.length) { lines.push("## Checks this test does not run", "", "A reused block's check inside a Tosca If branch that this test does not take: proven unreached by a forced error, so it is not a weak check. A test that takes the branch mutates it.", ""); for (const t of unreached) for (const x of t.gates.mutationChecks.notReached) lines.push(`- **${t.name}**: \`${x.statement}\` (${x.flow})`); lines.push(""); }
    const surv = tests.filter((t) => t.gates?.mutationChecks?.survived?.length);
    if (surv.length) { lines.push("## Surviving mutants (a check that cannot fail)", ""); for (const t of surv) for (const x of t.gates.mutationChecks.survived) lines.push(`- **${t.name}**: ${x.how}: \`${x.statement}\``); lines.push(""); }
  }
  // Review notes once per note, with the number of TestCases (the 0.2.1 list repeated block notes per test).
  const notes = new Map();
  // Per-block "matched by name" notes of one test are one line (L3 of the rehearsal).
  for (const t of tests) {
    const byName = (t.review ?? []).filter((r) => /reused block matched by name/.test(r));
    const rest = (t.review ?? []).filter((r) => !/reused block matched by name/.test(r));
    if (byName.length) { const k = `${byName.length} reused block(s) matched by name (the MCP server returns no link): ${byName.map((r) => /to "([^"]+)"/.exec(r)?.[1]).filter(Boolean).join(", ")}`; notes.set(k, [...(notes.get(k) ?? []), t.name]); }
    for (const r of rest) notes.set(r, [...(notes.get(r) ?? []), t.name]);
  }
  // Each note with what to do and whether it blocks closing.
  const advice = (r) => /matched by name/.test(r) ? ["confirm it is the block Tosca uses (the MCP server gives no link)", "no, when the test passes and every mutant is killed"]
    : /\.NET regex/.test(r) ? ["nothing when the check passes and its mutant is killed; otherwise compare .NET and JavaScript regex syntax", "no"]
    : /fixed wait dropped/.test(r) ? ["nothing: actions and assertions wait automatically", "no"]
    : /While converted|Do converted/.test(r) ? ["check that the loop bound (MaximumRepetitions) still fits the application", "no"]
    : /Close Program|browser session reset/.test(r) ? ["nothing: every test starts in a fresh browser context", "no"]
    : /Index|ConstraintIndex/.test(r) ? ["prove the locator on the live page", "yes, until proven"]
    : /none of its \d+ Tosca check\(s\) looks for an error/.test(r) ? ["ask the test owner whether the Tosca test checks what its name says; if not, fix it in Tosca and run the migration again", "no"]
    : /the migration types the password of the persona account/.test(r) ? ["nothing while the test passes and its verdict is the same as Tosca; if Tosca's sign-in was rejected, ask the test owner for the step's value", "no"]
    : /types a wrong password on purpose/.test(r) ? ["ask the test owner for the wrong password this test types, and put it in the named variable", "yes, until the value is set"]
    : /stored as plain text in Tosca/.test(r) ? ["rotate the password and make the Tosca value a Password type; put the value in the named variable", "yes, until the value is set"]
    : ["review against the Tosca step", "no"];
  if (notes.size) { lines.push(`## To review`, ``, `| Note | TestCases | What to do | Blocks closing |`, `|---|---|---|---|`); for (const [r, ts] of notes) { const [act, block] = advice(r); lines.push(`| ${r.replace(/\|/g, "/")} | ${ts.length}${ts.length <= 3 ? `: ${ts.join(", ")}` : ""} | ${act} | ${block} |`); } lines.push(""); }
  if (verify?.scan?.length) { lines.push(`## Static findings`, ``); for (const s of verify.scan) lines.push(`- ${s.file}:${s.line} ${s.issue}`); lines.push(""); }
  return lines.join("\n");
}

main().catch((e) => { console.error(`t2p: ${e.message}`); process.exit(1); });
