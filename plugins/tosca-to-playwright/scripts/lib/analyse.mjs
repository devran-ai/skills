// Source analysis: turns the Tosca structure into Playwright design recommendations, a decision per TestCase and
// level-debt candidates. Offline and deterministic. Optional Pega facts (read through the Pega plugin by the skill)
// add platform, personas and decision rules; every finding names its source.
import { inventory, cpNames, cpPresent, testType } from "./inventory.mjs";
import { buildProject } from "./project.mjs";
import { relocate } from "./layout.mjs";

const VERIFY = /^(Verify|WaitOn)$/i;
const words = (s) => String(s ?? "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const norm = (s) => words(s).join("");
const slug = (s) => words(s).join("-") || "tests";
// "TemplateInstance of PLR - EligibilityReview - LoanDecisioning Template" -> "eligibility-review-loan-decisioning"
const dataName = (s) => slug(String(s).replace(/^TemplateInstance of\s+/i, "").replace(/\s+Template$/i, "").split(/\s+-\s+/).slice(-2).join(" "));

// Role from the block's own name first (a login block may nest a cookie block); module names only as a fallback.
function blockRole(name, moduleNames) {
  if (/environment|gate|ping|availab|health/i.test(name)) return "gate";
  if (/reset|close program|log ?off|logout|clear/i.test(name)) return "reset";
  if (/log ?in|logon|sign ?in|persona|session/i.test(name)) return "auth";
  if (/cookie|consent|privacy|popup|banner/i.test(name)) return "overlay";
  if (/assignment|case ?view|stages?\b|portal|create menu|work ?list|work ?queue/i.test(name)) return "pega-layer";
  if (moduleNames.some((m) => /login/i.test(m))) return "auth";
  return "flow";
}

// Checks (Verify/WaitOn with content) and module names inside a node list, following nested blocks once.
function scanNodes(nodes, model, acc, seen = new Set()) {
  for (const n of nodes ?? []) {
    if (n.disabled) continue;
    if (n.kind === "step") {
      const mod = model.modules[n.moduleId];
      if (mod) { acc.modules.add(mod.name); acc.moduleIds.add(n.moduleId); }
      const visit = (v) => {
        if (v.disabled) return;
        const mode = String(v.actionMode ?? "Input");
        if (VERIFY.test(mode) && String(v.value ?? "") !== "") acc.checks.push({ attribute: mod?.attrs?.[v.attrId]?.name ?? v.name, module: mod?.name ?? null });
        if (/persona/i.test(v.name ?? "") && String(v.value ?? "") && !/\{/.test(String(v.value))) acc.personas.add(String(v.value));
        for (const c of v.children ?? []) visit(c);
      };
      for (const v of n.values) visit(v);
    }
    if (n.kind === "block") {
      acc.blocks.add(n.blockId ?? n.name);
      for (const pv of Object.entries(n.params ?? {})) if (/persona/i.test(pv[0]) && pv[1] && !/\{/.test(String(pv[1]))) acc.personas.add(String(pv[1]));
      const b = model.blocks[n.blockId];
      if (b && !seen.has(b.id)) { seen.add(b.id); scanNodes(b.steps, model, acc, seen); seen.delete(b.id); }
    }
    if (n.kind === "flow") for (const br of Object.values(n.branches)) scanNodes(br.nodes, model, acc, seen);
    if (n.children) scanNodes(n.children, model, acc, seen);
  }
  return acc;
}
const acc0 = () => ({ checks: [], modules: new Set(), moduleIds: new Set(), blocks: new Set(), personas: new Set() });

export function analyse(model, { objects, pegaFacts, layout = null } = {}) {
  const inv = inventory(model, { objects });
  const tests = model.tests.filter((t) => !t.isTemplate);
  const runnable = tests.filter((t) => !t.manual && !t.disabled);

  // Blocks: role, reuse, checks, nesting.
  const blocks = Object.values(model.blocks).map((b) => {
    const own = scanNodes(b.steps, model, acc0());
    const direct = scanNodes(b.steps, model, acc0(), new Set([b.id]));
    const usedBy = runnable.filter((t) => scanNodes(t.steps, model, acc0()).blocks.has(b.id)).length;
    const role = blockRole(b.name, [...own.modules]);
    return { id: b.id, name: b.name, role, usedBy, share: runnable.length ? usedBy / runnable.length : 0, checks: own.checks.length, nested: [...direct.blocks].filter((x) => x !== b.id).map((id) => model.blocks[id]?.name ?? id) };
  }).sort((a, b) => b.usedBy - a.usedBy);

  const rec = (signal, value, recommendation, evidence, confidence = "high", source = "tosca snapshot") => ({ signal, value, recommendation, evidence, confidence, source });
  const signals = [];
  for (const b of blocks) {
    const pct = `${b.usedBy}/${runnable.length}`;
    if (b.role === "auth") signals.push(rec("login/persona block", `${b.name}: in ${pct} TestCases${b.nested.length ? `, nests ${b.nested.join(", ")}` : ""}`, b.share >= 0.8 ? "Pega layer `as(persona)`: login per test by default; storageState per persona account after its proof. Tests whose purpose is the login itself keep an explicit login." : "login inside the tests that use it, through `as(persona)`", [b.id]));
    if (b.role === "gate") signals.push(rec("environment gate block", `${b.name}: ${b.checks} check(s), in ${pct}`, "gate setup project (runs once per run; its checks are counted there once and recorded in changes.md)", [b.id]));
    if (b.role === "reset") signals.push(rec("session reset block", `${b.name}: ${b.checks} check(s)`, b.checks === 0 ? "dropped: every test starts in a fresh browser context (recorded in changes.md)" : "kept as teardown: it holds checks", [b.id]));
    if (b.role === "overlay") signals.push(rec("overlay block", b.name, "`page.addLocatorHandler` in the Pega layer (handlePrivacyDialog)", [b.id]));
    if (b.role === "pega-layer") signals.push(rec("platform block", `${b.name}: in ${pct}`, "call of the Pega layer (for example CaseView.expandAssignments); no copy per test", [b.id]));
    if (b.role === "flow" && b.usedBy > 0) signals.push(rec("reused block", `${b.name}: in ${pct}`, b.usedBy > 1 ? "flow function in src/<case-type>/" : "inline in its test (single use)", [b.id], "medium"));
  }
  const instances = new Map();
  for (const t of tests) if (t.template) instances.set(t.template.instanceId, { name: t.template.instanceName, rows: (instances.get(t.template.instanceId)?.rows ?? 0) + 1 });
  for (const [id, i] of instances) signals.push(rec("template rows", `${i.name}: ${i.rows} rows`, "typed data module with stable row ids; one data-driven spec", [id]));
  if (typeof inv.context === "object" && inv.context.requirements) signals.push(rec("requirements", `${inv.context.requirements} Requirements`, "`@req-<id>` tags and a requirement annotation; traceability export", [], "medium"));
  for (const l of inv.executionLists) signals.push(rec("ExecutionList", `${l.name}: ${l.tests} TestCases`, `tag @${slug(l.name)} and an npm script`, [l.id]));
  // M3 (rehearsal): a TestCase whose name promises a rejection types a wrong password on purpose: it keeps its own
  // step value (@t2p-negative). Named here so the owner can give that value before generation.
  const negative = tests.filter((t) => /invalid|wrong|incorrect|reject|negative|denied|unauthori[sz]ed|ungültig|falsch|ongeldig|onjuist|fout|geweigerd/i.test(t.name ?? ""));
  if (negative.length) signals.push(rec("negative sign-in tests", negative.map((t) => t.name).join("; "), "tagged @t2p-negative: they keep their own step password (T2P_SECRET_STEP_<NAME>), never an account's; the test owner gives the wrong value they type", negative.map((t) => t.id), "high"));
  const vf = inv.failureSettings.OnVerificationFailure ?? {};
  signals.push(rec("failure setting", Object.entries(vf).map(([k, v]) => `${k} (${v})`).join("; "), Object.keys(vf).some((k) => /continue/i.test(k)) ? "not supported in this version: Continue scopes are generated with hard expect (the test stops at the first failed check), so L6 (the same failed step) is not comparable there; kept as a known limit" : "hard expect (Tosca stops the TestCase at the first failed check)", [], "high"));
  if ((inv.failureSettings.TestCaseRetries && Object.keys(inv.failureSettings.TestCaseRetries).some((k) => /^[1-9]/.test(k)))) signals.push(rec("Tosca retries", JSON.stringify(inv.failureSettings.TestCaseRetries), "Playwright keeps retries 0; a Tosca verdict that needed a retry is its own comparison category", []));

  // Platform and personas.
  // Personas by the number of TestCases that use them (most used first: it is the default persona of the samples).
  const personaUse = new Map();
  for (const t of runnable) for (const p of scanNodes(t.steps, model, acc0()).personas) personaUse.set(p, (personaUse.get(p) ?? 0) + 1);
  const personas = [...personaUse].sort((x, y) => y[1] - x[1]).map(([p]) => p);
  const platform = pegaFacts?.application?.constellation ? "pega-constellation" : inv.platformGuess;
  const platformSource = pegaFacts?.application?.constellation !== undefined ? "pega plugin" : "tosca module identification";
  const caseTypes = pegaFacts?.caseTypes?.map((c) => c.name) ?? [];

  // Level debt: a check on a field that Pega calculates or decides is business logic tested through the UI.
  const computed = new Map();
  for (const p of pegaFacts?.calculatedProperties ?? []) computed.set(norm(p), p);
  for (const d of pegaFacts?.decisionRules ?? []) computed.set(norm(d.name), d.name);

  const areaOf = (t) => {
    const parts = String(t.name).split(/\s+-\s+/);
    return slug(parts.length >= 3 ? parts[1] : parts.length === 2 ? parts[0] : "tests");
  };
  const decisions = [];
  for (const t of tests) {
    const path = String(t.nodePath ?? "");
    const a = scanNodes(t.steps, model, acc0());
    // A decision table that carries the rule is named before a declare expression that only shows its result.
    const tables = (pegaFacts?.decisionRules ?? []).map((d) => d.name);
    const debt = [...new Set(a.checks.map((c) => computed.get(norm(c.attribute))).filter(Boolean))].map((r) => {
      if (tables.includes(r)) return `${r} (decision table)`;
      const t = tables.find((d) => norm(r).includes(words(d)[0] ?? "\u0000"));
      return t ? `decision table ${t} (by name; verify) → ${r} (declare expression)` : `${r} (declare expression)`;
    });
    // M1 (rehearsal): a checked field that no property matches, but whose first word names a decision table
    // ("Eligibility status" and the table "EligibilityCheck"), is that table's outcome: level debt, to verify.
    if (!debt.length) for (const d of tables) { const w = words(d)[0]; if (w && w.length > 3 && a.checks.some((c) => words(String(c.attribute ?? ""))[0] === w)) debt.push(`decision table ${d} (by name; verify)`); }
    const sandbox = inv.testcases.sandboxOrPersonal.some((s) => s.id === t.id);
    const types = new Set([...a.moduleIds].map((id) => model.modules[id]).filter(Boolean).map((m) => m.type === "ApiModule" ? "api" : String(m.engine ?? "")));
    let decision, reason;
    if (sandbox) { decision = "Exclude"; reason = "sandbox or personal folder; included only on confirmation"; }
    else if (t.manual) { decision = "Keep"; reason = "manual TestCase (not automated in Tosca)"; }
    else if (t.disabled) { decision = "Retire (proposed)"; reason = "disabled in Tosca; the owner decides"; }
    else if ([...a.moduleIds].map((id) => model.modules[id]).filter(Boolean).some((m) => testType(m) === "non-web")) { decision = "Keep"; reason = "non-web engine (SAP, mobile or desktop): classified and reported, not converted"; }
    else if ([...types].some((x) => /^(xml|json)$/i.test(x))) { decision = "Keep (for now)"; reason = "XML/JSON payload test: payload layer comes on evidence (0.3.x)"; }
    else { decision = "Move"; reason = "web UI test on the target platform"; }
    const missingTcps = inv.tcpGaps.filter((g) => g.test === t.name).flatMap((g) => g.missing);
    // A TestCase in no ExecutionList has no configuration in Tosca (Tosca never runs it). Suggest the configuration
    // whose parameters cover everything it uses; the owner decides (plan.json assignConfig), never the plugin.
    let configSuggestion = null;
    if (!t.configs.length && missingTcps.length && !inv.testcases.sandboxOrPersonal.some((x) => x.id === t.id)) {
      const used = new Set(JSON.stringify(t.steps).match(/\{CP\[[^"]*?\]\}/g)?.flatMap((x) => cpNames(x)) ?? []);
      for (const id of a.blocks) for (const x of JSON.stringify(model.blocks[id]?.steps ?? []).match(/\{CP\[[^"]*?\]\}/g) ?? []) for (const n of cpNames(x)) used.add(n);
      const fit = model.configs.find((c) => [...missingTcps].every((n) => cpPresent(n, [...Object.keys(c.params), ...Object.keys(t.ownTcps)])));
      if (fit) configSuggestion = { id: fit.id, name: fit.name, reason: `its parameters cover the ${missingTcps.length} missing ones` };
    }
    decisions.push({
      id: t.id, name: t.name, area: areaOf(t), decision, reason,
      levelDebt: debt.length ? { rules: debt, recommendation: "Redesign candidate: test the rule with PegaUnit or a DX API check; keep the UI test only for UI risk", source: "pega plugin" } : null,
      checks: a.checks.length, blocks: a.blocks.size, missingTcps, configSuggestion, row: t.template ? t.template.instanceName : null,
    });
  }

  const areas = {};
  for (const d of decisions.filter((x) => x.decision === "Move")) (areas[d.area] ||= []).push(d.name);
  const blueprint = {
    recommended: "A",
    reason: "Layered Playwright with the Pega layer fits a test or development team maintaining the suite; the official Playwright patterns.",
    alternative: "B (BDD on A) when business analysts or product owners will read or write the scenarios",
    signalsForB: [typeof inv.context === "object" && inv.context.requirements ? `${inv.context.requirements} Requirements linked` : null, instances.size ? `${instances.size} TestCase-Design template(s)` : null].filter(Boolean),
    notOffered: "C (specification-driven) is shown as a prototype; built in 0.4.0",
  };
  // The proposed structure is what the layered generator will really write (generated in memory now), so the user
  // approves exactly what they get.
  let generated = null;
  let signedIn = null;
  try {
    const built = buildProject(model, { layered: true, platform, caseType: caseTypes[0], blockRoles: Object.fromEntries(blocks.map((b) => [b.id, b.role])), decisions: Object.fromEntries(decisions.map((d) => [d.id, d])) });
    const keys = Object.keys(built.files);
    // Personas the generated specs sign in as; the others keep the Tosca login (credentials from TCPs and step secrets).
    signedIn = new Set(keys.filter((k) => /^tests\//.test(k)).flatMap((k) => [...built.files[k].matchAll(/signIn\("([^"]+)"\)/g)].map((m) => m[1])));
    const count = (re) => keys.filter((k) => re.test(k)).length;
    const specs = keys.filter((k) => /^tests\/.*\.spec\.ts$/.test(k)).map((k) => `${k} (${built.ledgerTests.filter((t) => t.file === k).length} tests)`);
    // Sample: the first data-driven test (else the first test) exactly as generation writes it, 40 lines at most.
    const specKey = keys.find((k) => /^tests\/.*\.spec\.ts$/.test(k) && /for \(const row of/.test(built.files[k])) ?? keys.find((k) => /^tests\/.*\.spec\.ts$/.test(k));
    const specSrc = specKey ? built.files[specKey].split("\n").filter((l) => !/^\/\/ Generated by|^void expect/.test(l)) : [];
    const start = Math.max(0, specSrc.findIndex((l) => /^(for \(const row of|test\()/.test(l)));
    const sampleCode = specKey ? [...specSrc.filter((l) => /^import /.test(l)), "", ...specSrc.slice(start, start + 40), ...(specSrc.length > start + 40 ? ["  // ..."] : [])].join("\n") : "";
    generated = { sampleCode, files: keys.length, screens: count(/^src\/screens\//), flows: keys.filter((k) => /^src\/flows\//.test(k)), data: keys.filter((k) => /^src\/data\//.test(k)).map((k) => `${k} (${built.ledgerTests.filter((t) => t.rowsVar && built.files[k].includes(`export const ${t.rowsVar} `)).length} rows)`), specs, covered: built.ledgerTests.filter((t) => t.status === "covered").map((t) => `${t.name} (${t.coveredBy})`) };
    // Blueprint B on the same TestCases, also generated in memory: the prototype shows the real feature and steps.
    try {
      const bdd = buildProject(model, { layered: true, bdd: true, platform, caseType: caseTypes[0], blockRoles: Object.fromEntries(blocks.map((b) => [b.id, b.role])), decisions: Object.fromEntries(decisions.map((d) => [d.id, d])) });
      const bk = Object.keys(bdd.files);
      const feat = bk.find((k) => /^features\/.*\.feature$/.test(k) && /Scenario Outline/.test(bdd.files[k])) ?? bk.find((k) => /^features\/.*\.feature$/.test(k));
      const cut = (text, n) => { const l = text.split("\n"); return [...l.slice(0, n), ...(l.length > n ? ["# ..."] : [])].join("\n"); };
      const steps = bk.filter((k) => /^steps\/.*\.steps\.ts$/.test(k)).map((k) => bdd.files[k].split("\n").filter((l) => !/^\/\/ Generated by|^import /.test(l)).join("\n").trim());
      generated.bdd = feat ? { feature: feat, featureText: cut(bdd.files[feat], 45), stepsText: cut(steps.join("\n\n"), 40).replace(/^# \.\.\.$/m, "// ..."), features: bk.filter((k) => /^features\//.test(k)), steps: bk.filter((k) => /^steps\//.test(k)), flows: bk.filter((k) => /^src\/flows\/[^/]+\/[^/]+\.ts$/.test(k)) } : null;
    } catch (e) { generated.bdd = { error: String(e.message) }; }
  } catch (e) { generated = { error: String(e.message) }; }
  // The template-rows signal says what generation really does with the rows (data modules and single tests).
  if (generated && !generated.error) for (const sig of signals.filter((x) => x.signal === "template rows")) {
    const inData = generated.data.reduce((n, d) => n + Number(/\((\d+) rows\)/.exec(d)?.[1] ?? 0), 0);
    sig.recommendation = `${generated.data.length} data module(s) with ${inData} row(s), one data-driven test each${inData < Number(/(\d+) rows/.exec(sig.value)?.[1] ?? 0) ? `; ${Number(/(\d+) rows/.exec(sig.value)[1]) - inData} row(s) with a different step structure stay single tests` : ""}`;
  }
  const structure = {
    generated,
    projects: ["gate (setup)", "auth (setup, only with storageState)", `one project per Tosca configuration: ${["default", ...model.configs.map((c) => c.name)].join(", ")}`, "framework (self-tests)", "contract"],
    folders: generated?.error ? [`(structure not computed: ${generated.error})`] : [
      `src/pega/ (Pega layer: fields, case view, portal, tables, sign-in, gate)`,
      `src/screens/ (${generated.screens} screens, one per Tosca module)`,
      ...(generated.flows.length ? [`src/flows/ (${generated.flows.map((f) => f.replace(/^src\/flows\/|\.ts$/g, "")).join(", ")})`] : []),
      ...generated.data,
      ...generated.specs,
      ...(generated.covered.length ? [`covered by the Pega layer, no spec: ${generated.covered.join("; ")}`] : []),
    ],
    personas,
    personaUse: Object.fromEntries(personaUse),
    // Tosca persona -> configuration key of the generated project -> environment variable names.
    personaMap: personas.map((p) => { const k = p.replace(/[^A-Za-z0-9]/g, ""); const kept = signedIn ? !signedIn.has(p) : false; return { tosca: p, key: kept ? null : k, userVariable: kept ? null : `PEGA_USER_${k.toUpperCase()}_1`, passwordVariable: kept ? null : `PEGA_PASSWORD_${k.toUpperCase()}_1`, keptLogin: kept, tests: personaUse.get(p) }; }),
  };  // S13: in an existing project the proposed structure shows where generation really writes (the detect-target layout).
  if (layout?.existing) {
    const rl = (x) => String(x).replace(/^(src|tests|features|steps|config)\/[^\s,;]*/, (p) => relocate(p, layout)).replace(/^(covered by the Pega layer, no spec: )/, "$1");
    structure.folders = structure.folders.map(rl);
    if (structure.generated?.bdd && !structure.generated.bdd.error) for (const k of ["features", "steps", "flows"]) structure.generated.bdd[k] = structure.generated.bdd[k].map(rl);
    structure.layout = { src: layout.srcRoot, tests: layout.testsRoot, config: layout.configRoot };
  }

  return { format: 1, workspace: inv.workspace, platform: { value: platform, source: platformSource, caseTypes, dxApiV2: pegaFacts?.dxApiV2 ? (pegaFacts.dxApiV2.reachable ? "reachable" : "not reachable") : "not checked", pegaPersonas: pegaFacts?.personas ?? [], fourEyes: pegaFacts?.fourEyes ?? null }, blocks, signals, decisions, areas, structure, blueprint, inventorySummary: { testcases: inv.testcases.total, ready: inv.testcases.ready, unresolvedToday: inv.generatorToday.unresolvedItems, tcpGaps: inv.tcpGaps.length }, sources: { tosca: "snapshot/model", pega: pegaFacts ? pegaFacts.source : "none (Pega plugin not used)" } };
}

// The one journey list: the skill shows the same steps, with done / now / next markers.
export const JOURNEY = [
  ["Check environment", "here (t2p doctor)", "nothing, unless blocked"],
  ["Read Tosca", "the Tosca machine, read-only (t2p extract); skipped with an existing snapshot or model", "nothing, unless blocked"],
  ["Inventory", "here, on the snapshot or model", "nothing"],
  ["Analyse", "here", "nothing"],
  ["Plan", "here", "at most 2 rounds of 4 questions; per-slice questions later"],
  ["Generate", "here", "nothing; then fill the environment file"],
  ["Prove", "here, against the application", "missing variables, if any"],
  ["Compare with Tosca", "results read on the Tosca machine; compared here", "nothing, unless blocked"],
  ["Report and open items", "here", "one question per cause that needs you"],
  ["Cut over", "your team", "the accountable owner approves"],
];
export function journeyMarkdown(current) {
  return ["| # | Step | Runs where | What you are asked | Status |", "|---|---|---|---|---|", ...JOURNEY.map(([s, w, q], i) => `| ${i + 1} | ${s} | ${w} | ${q} | ${i + 1 < current ? "done" : i + 1 === current ? "**now**" : i + 1 === current + 1 ? "next" : "later"} |`)].join("\n");
}

export function architectureMarkdown(a) {
  const L = [];
  L.push(`# Migration architecture: ${a.workspace ?? "workspace"}`, "");
  L.push("## Your journey", "", journeyMarkdown(4), "");
  L.push("## Platform", "", `- **${a.platform.value}** (source: ${a.platform.source}).`, `- Case types: ${a.platform.caseTypes.join(", ") || "not checked"}.`, `- DX API v2: ${a.platform.dxApiV2}.`, ...(a.platform.pegaPersonas.length ? [`- Pega personas: ${a.platform.pegaPersonas.map((p) => `${p.name} (${p.role})`).join(", ")}.`] : []), ...(a.platform.fourEyes ? [`- Four-eyes rule: ${a.platform.fourEyes}.`] : []), `- Personas used by the Tosca tests: ${a.structure.personas.join(", ") || "none found"}.`, "",
    ...(a.structure.personaMap?.length ? ["| Tosca persona | Key in the environment file | Variables to set | TestCases |", "|---|---|---|---|", ...a.structure.personaMap.map((p) => (p.keptLogin ? `| ${p.tosca} | none (not signed in by the layer) | none: its tests keep the Tosca login; credentials from the Tosca TCPs and step secrets, listed in \`.env.example\` | ${p.tests} |` : `| ${p.tosca} | ${p.key} | ${p.userVariable}, ${p.passwordVariable} | ${p.tests} |`)), ""] : []));
  L.push("## What the Tosca structure becomes", "", "| Signal | Found | Playwright design | Source |", "|---|---|---|---|", ...a.signals.map((s) => `| ${s.signal} | ${s.value} | ${s.recommendation} | ${s.source} |`), "");
  L.push("## Proposed structure", "", "```", ...a.structure.folders, `projects: ${a.structure.projects.join(" → ")}`, "```", "");
  L.push("## Architecture", "", `Recommended: **${a.blueprint.recommended}**. ${a.blueprint.reason}`, `Alternative: ${a.blueprint.alternative}.${a.blueprint.signalsForB.length ? ` Signals present: ${a.blueprint.signalsForB.join("; ")}.` : ""}`, `${a.blueprint.notOffered}.`, "See `blueprints/A.md` and `blueprints/B.md`.", "");
  const by = (d) => a.decisions.filter((x) => x.decision.startsWith(d));
  L.push("## Decision per TestCase", "", "| Decision | Count |", "|---|---|", ...["Move", "Keep", "Retire", "Exclude"].map((d) => `| ${d} | ${by(d).length} |`), "");
  const debt = a.decisions.filter((d) => d.levelDebt);
  if (debt.length) { L.push(`### Level debt (${debt.length} TestCases check business logic through the UI)`, "", "Migrated as Move now (behaviour 1:1). Recommended follow-up: test these rules below the UI.", "", "| TestCase | Rule(s) | Source |", "|---|---|---|", ...debt.map((d) => `| ${d.name} | ${d.levelDebt.rules.join(", ")} | ${d.levelDebt.source} |`), ""); }
  const other = a.decisions.filter((d) => d.decision !== "Move");
  if (other.length) { L.push("### Not moved now", "", ...other.map((d) => `- **${d.name}**: ${d.decision} (${d.reason})`), ""); }
  const gaps = a.decisions.filter((d) => d.missingTcps.length && d.decision === "Move");
  if (gaps.length) { L.push("### Fix before generating", "", ...gaps.map((d) => `- **${d.name}**: configuration parameters missing: ${d.missingTcps.join(", ")}.${d.configSuggestion ? ` Not in any ExecutionList; proposed: run it with configuration "${d.configSuggestion.name}" (${d.configSuggestion.reason}) - owner decision in plan.json (assignConfig).` : ""}`), ""); }
  L.push("## Sources", "", `- Tosca: ${a.sources.tosca}.`, `- Pega: ${a.sources.pega}.`, "");
  return L.join("\n");
}

// Fills a blueprint prototype with this workspace's names and numbers.
export function fillBlueprint(text, a) {
  const caseType = a.platform.caseTypes[0] ?? "app";
  const sample = a.decisions.find((d) => d.decision === "Move" && d.row) ?? a.decisions.find((d) => d.decision === "Move");
  const check = sample ? (a.decisions.length ? (sample.levelDebt?.rules?.[0] ?? null) : null) : null;
  const firstTemplate = a.signals.find((s) => s.signal === "template rows");
  const area = sample?.area ?? "tests";
  const sampleCheck = check ? check.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])/g, (m, c) => ` ${c.toLowerCase()}`) : "Status";
  const values = {
    workspace: a.workspace ?? "this workspace",
    caseTypeSlug: slug(caseType), caseTypes: a.platform.caseTypes.join(", ") || "the application",
    specCount: Object.keys(a.areas).length, templateCount: a.signals.filter((s) => s.signal === "template rows").length,
    projects: a.structure.projects.join(" → "), folders: a.structure.folders.join("\n"),
    sampleTest: sample?.name ?? "-", sampleFlow: `submit${caseType.replace(/[^A-Za-z0-9]/g, "")}`,
    sampleData: firstTemplate ? dataName(firstTemplate.value.split(":")[0]) : "rows", sampleTag: a.signals.find((s) => s.signal === "ExecutionList")?.recommendation.match(/@([a-z0-9-]+)/)?.[1] ?? "regression",
    persona: a.structure.personas[0] ?? "Persona", sampleCheck, sampleCheckLower: sampleCheck.toLowerCase(),
    sampleCode: a.structure.generated?.sampleCode || "(no test generated)",
    bddFeature: a.structure.generated?.bdd?.featureText || "(no feature generated)", bddSteps: a.structure.generated?.bdd?.stepsText || "(no steps generated)",
    bddFiles: a.structure.generated?.bdd?.features ? [...a.structure.generated.bdd.features, ...a.structure.generated.bdd.steps, ...a.structure.generated.bdd.flows].join("\n") : "(not computed)",
    signalsForB: a.blueprint.signalsForB.join("; ") || "none found", sampleArea: area, sampleAreaTitle: area.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()),
  };
  return text.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in values ? String(values[k]) : m));
}
