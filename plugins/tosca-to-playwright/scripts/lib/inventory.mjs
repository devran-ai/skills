import { buildProject } from "./project.mjs";

// Read-only inventory of a Tosca scope, computed offline from the migration model (and the raw snapshot when present).
// It counts what the scope uses and says, per construct, what the plugin does with it today. It never guesses:
// a signal it cannot read is reported as "unknown".

// Whole folder names only: "PersonalLoanRequest" is a product folder, "Personal" or "zzSandbox" are not.
export const SANDBOX = /(^|\/)(zz[^/]*|[^/]*sandbox[^/]*|scratch(pad)?|playground|personal|private|my[ _-]?tests?|tmp|temp)(\/|$)/i;
const STATUS = /(^|\/)(in ?review|draft|wip|work in progress|obsolete|deprecated|archive[d]?|old|to ?delete)(\/|$)/i;
const TOKEN = /\{([A-Za-z]+)\[/g;
const FAILURE_TCPS = ["OnVerificationFailure", "OnExceptionFailure", "OnDialogFailure", "TestCaseRetries", "RetryLevel"];

// Status of each construct in plugin 0.2.1 (the generator in use today) and where 0.3.0 takes it (plan draft 6.1 §17.4).
export const COVERAGE = {
  "action:Input": ["automatic", "automatic"], "action:Verify": ["automatic", "automatic"], "action:WaitOn": ["automatic", "automatic"],
  "action:Buffer": ["automatic", "automatic"], "action:Constraint": ["unresolved", "automatic (tables)"], "action:Select": ["unresolved", "automatic (tables)"],
  "action:Exclude": ["comment only (review: table steering)", "automatic (tables)"], "action:DoNothing": ["comment only", "comment only"], "action:Insert": ["automatic (as Input)", "automatic"], "action:Delete": ["unresolved", "completion loop"], "action:other": ["unresolved", "completion loop"],
  "steering:$/#": ["unresolved", "automatic (tables)"],
  "token:CP": ["automatic", "automatic"], "token:PL": ["automatic", "automatic"], "token:B": ["automatic", "automatic"], "token:DATE": ["automatic", "automatic"],
  "token:DATE-workday": ["refused", "completion loop (holiday calendar) or Keep"], "token:RND": ["automatic", "automatic"], "token:MATH": ["automatic", "automatic"],
  "token:STRINGSEARCH": ["automatic", "automatic"], "token:REGEX": ["automatic", "automatic"], "token:CALC": ["unresolved", "completion loop"], "token:XL": ["unresolved", "regenerate from TemplateInstance"],
  "token:TDS": ["not handled", "data contracts + factories"], "token:RES": ["unresolved", "completion loop (resource file → fixture or config)"], "token:other": ["unresolved", "completion loop"],
  "condition:step/value": ["unresolved", "automatic"], "repetition:step/folder": ["unresolved", "automatic"],
  "flow:If/While/Do": ["automatic", "automatic"], "block:reused": ["automatic", "Pega layer or flow"], "block:matched-by-name": ["automatic (review)", "automatic (review)"],
  "recovery/cleanup": ["note only", "automatic (handler, fixture, teardown)"], "template:rows": ["automatic", "automatic (data module)"],
  "module:api": ["status only", "API layer when present"], "module:db": ["not handled", "0.3.x on evidence"], "module:non-web": ["not handled", "Keep (not a Playwright target)"], "module:xml/json": ["unresolved (no identification)", "payload checks in Node (ajv for JSON; XSD to verify)"],
  "ident:index": ["review", "completion loop (identity proof)"], "ident:image": ["unresolved", "completion loop or Keep"], "ident:anchor": ["review", "completion loop (identity proof)"],
};


// {CP[name]} names with balanced brackets; a name may itself hold tokens, e.g. {CP[PEGA_User_{B[PEGA_Persona]}]}.
export function cpNames(text) {
  const out = [];
  const re = /\{CP\[/gi;
  let m;
  while ((m = re.exec(text))) {
    let depth = 1, i = m.index + m[0].length;
    const start = i;
    for (; i < text.length && depth > 0; i++) { if (text[i] === "[") depth++; else if (text[i] === "]") depth--; }
    if (depth === 0) out.push(text.slice(start, i - 1));
  }
  return out;
}
// A dynamic name (holding a token) is present when at least one parameter matches its pattern.
export function cpPresent(name, keys) {
  if (!/\{/.test(name)) return keys.some((k) => k.toLowerCase() === name.toLowerCase());
  const pattern = new RegExp(`^${name.split(/\{[A-Za-z]+\[[^\]]*\]\}/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}$`, "i");
  return keys.some((k) => pattern.test(k));
}

const inc = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };

function identKind(props = {}) {
  const css = String(props.CssSelector ?? "");
  if (props.TestId || props["data-testid"] || /data-testid=/.test(css)) return "data-testid";
  if (/data-test-id=/.test(css) || props["data-test-id"]) return "data-test-id";
  if (props.Image || /image/i.test(String(props.Engine ?? "")) || props.ExternalEngine) return "image";
  if (props.Anchor || props.AnchorId) return "anchor";
  if (props.Index != null || props.ConstraintIndex != null) return "index";
  if (props.Id) return "id";
  if (props.XPath) return "xpath";
  if (props.AriaLabel || props["aria-label"] || props.Label || /aria-label/.test(css)) return "label";
  if (css) return "css";
  if (props.InnerText || props.Title || props.Name) return "text/name";
  return "none";
}

export function testType(mod) {
  if (!mod) return "unknown";
  const name = String(mod.name ?? "");
  const p = mod.props ?? {};
  const impl = String(p.ImplementationType ?? "");
  if (/^ApiModule$/i.test(mod.type ?? "") || /^API$/i.test(String(mod.engine ?? ""))) return "api";
  if (/^(TBox )?DB /i.test(name) || /database/i.test(String(mod.engine ?? ""))) return "db";
  if (/^(Xml|Json)$/i.test(String(mod.engine ?? "")) || /XmlDocument|JsonDocument/i.test(String(p.BusinessType ?? ""))) return "xml/json payload";
  if (/^(SAP|JAVA)$/i.test(impl) || /^(SAP|Java|DotNet|UIA|WinX|HOST|PuTTY|TextStream|Mobile)/i.test(String(mod.engine ?? ""))) return "non-web";
  if (/^Html$/i.test(String(mod.engine ?? "")) || /HtmlDocument/i.test(String(p.BusinessType ?? ""))) return "web";
  if (/^Framework$/i.test(String(mod.engine ?? "")) || mod.isTBox) return "tbox";
  if (/excel|pdf|mail|file/i.test(String(mod.engine ?? "") + name)) return "file/mail";
  return "unknown";
}

function pegaMarker(props = {}) {
  const css = String(props.CssSelector ?? "");
  if (/data-testid='[^']*:(input|currency-input|number-input|combo-box|date-input|field-value-item|control|value)'|data-testid=':(case-view|stages|assignment|menu-item|assignment-action-buttons)/.test(css)) return "pega-constellation";
  if (/data-test-id=/.test(css)) return "pega-traditional";
  if (/^(txtUserID|txtPassword|sub)$/.test(String(props.Id ?? ""))) return "pega-login";
  return null;
}

export function inventory(model, { objects } = {}) {
  const inv = {
    format: 1, workspace: model.snapshot?.workspace?.name ?? null,
    testcases: { total: model.tests.length, ready: 0, manual: 0, disabled: 0, templateDefinition: 0, sandboxOrPersonal: [], statusFolder: [], notInExecutionList: [] },
    constructs: {}, actionModes: {}, tokens: {}, modules: { byTestType: {}, byIdentification: {}, used: 0 }, platform: {},
    failureSettings: {}, tcpGaps: [], executionLists: model.configs.map((c) => ({ id: c.id, name: c.name, tests: 0 })),
    unresolvedToday: model.unresolved.length, objectTypes: {},
  };
  const usedModules = new Set();
  const cpUse = new Map();
  const listOf = new Map(inv.executionLists.map((l) => [l.id, l]));

  const scanValue = (v, test) => {
    if (v.disabled) return;
    // Count an ActionMode only where the generator acts on it: a value with content (empty values are container nodes).
    const mode = String(v.actionMode || "Input").replace(/^<|>$/g, "");
    if (String(v.value ?? "") !== "" || /^Buffer$/i.test(mode)) { inc(inv.actionModes, mode); inc(inv.constructs, COVERAGE[`action:${mode}`] ? `action:${mode}` : "action:other"); }
    if (/^[$#]/.test(String(v.name ?? "")) || /\[[$#]/.test(String(v.name ?? ""))) inc(inv.constructs, "steering:$/#");
    if (v.condition) inc(inv.constructs, "condition:step/value");
    const s = String(v.value ?? "");
    for (const m of s.matchAll(TOKEN)) {
      const k = m[1].toUpperCase();
      inc(inv.tokens, k);
      inc(inv.constructs, COVERAGE[`token:${k}`] ? `token:${k}` : "token:other");
    }
    if (/\{DATE\[[^\]]*\]\[[^\]]*w/i.test(s)) inc(inv.constructs, "token:DATE-workday");
    for (const n of cpNames(s)) cpUse.get(test)?.add(n);
    for (const c of v.children ?? []) scanValue(c, test);
  };
  const scanModule = (mod, test) => {
    if (!mod) return;
    usedModules.add(mod.id);
    for (const p of [mod.props, ...Object.values(mod.attrs ?? {}).map((a) => a.props)]) for (const v of Object.values(p ?? {})) if (typeof v === "string" && !/^\{"\$id"/.test(v)) for (const n of cpNames(v)) cpUse.get(test)?.add(n);
  };
  const seenBlocks = new Set();
  const scanNodes = (nodes, test) => {
    for (const n of nodes ?? []) {
      if (n.disabled) continue;
      if (n.condition) inc(inv.constructs, "condition:step/value");
      if (n.repetition) inc(inv.constructs, "repetition:step/folder");
      if (n.kind === "step") { scanModule(model.modules[n.moduleId], test); for (const v of n.values) scanValue(v, test); }
      if (n.kind === "flow") { inc(inv.constructs, "flow:If/While/Do"); for (const b of Object.values(n.branches)) scanNodes(b.nodes, test); }
      if (n.kind === "block") {
        inc(inv.constructs, "block:reused");
        if (n.matchedByName) inc(inv.constructs, "block:matched-by-name");
        for (const pv of Object.values(n.params ?? {})) scanValue({ value: pv }, test);
        const b = model.blocks[n.blockId];
        if (b) scanNodes(b.steps, test);
        if (b && !seenBlocks.has(b.id)) seenBlocks.add(b.id);
      }
      if (n.kind === "folder") { if (n.reused) inc(inv.constructs, "block:reused"); scanNodes(n.children, test); }
      if (n.kind === "note") inc(inv.constructs, "recovery/cleanup");
      if (n.kind === "unresolved") scanNodes(n.children, test);
    }
  };

  for (const t of model.tests) {
    const path = String(t.nodePath ?? "");
    if (t.isTemplate) inv.testcases.templateDefinition++;
    else if (t.manual) inv.testcases.manual++;
    else if (t.disabled) inv.testcases.disabled++;
    else inv.testcases.ready++;
    if (SANDBOX.test(path)) inv.testcases.sandboxOrPersonal.push({ id: t.id, name: t.name, path });
    if (STATUS.test(path)) inv.testcases.statusFolder.push({ id: t.id, name: t.name, folder: path.match(STATUS)[2] });
    if (t.template) inc(inv.constructs, "template:rows");
    if (!t.isTemplate && !t.configs.length) inv.testcases.notInExecutionList.push({ id: t.id, name: t.name });
    for (const c of t.configs) { const l = listOf.get(c.configId); if (l) l.tests++; }
    cpUse.set(t, new Set());
    scanNodes(t.steps, t);

    // Effective failure and retry settings: the closest TCP wins (TestCase-level values were read with includeInherited).
    const contexts = t.configs.length ? t.configs.map((c) => ({ ...(model.configs.find((x) => x.id === c.configId)?.params ?? {}), ...t.ownTcps, ...c.entryOverrides })) : [t.ownTcps];
    for (const name of FAILURE_TCPS) {
      const vals = new Set(contexts.map((ctx) => ctx[name]?.value ?? "unknown (not a TCP here; workspace setting)"));
      for (const v of vals) { inv.failureSettings[name] ||= {}; inc(inv.failureSettings[name], String(v)); }
    }
    // TCP completeness per configuration context.
    if (!t.isTemplate && !t.manual) {
      const ctxs = t.configs.length ? t.configs.map((c) => ({ label: model.configs.find((x) => x.id === c.configId)?.name ?? c.configId, params: { ...(model.configs.find((x) => x.id === c.configId)?.params ?? {}), ...t.ownTcps, ...c.entryOverrides } })) : [{ label: "no ExecutionList (TestCase TCPs only)", params: t.ownTcps }];
      for (const ctx of ctxs) {
        const keys = Object.keys(ctx.params);
        const missing = [...cpUse.get(t)].filter((n) => !cpPresent(n, keys));
        if (missing.length) inv.tcpGaps.push({ test: t.name, context: ctx.label, missing });
      }
    }
  }
  for (const id of usedModules) {
    const mod = model.modules[id];
    inc(inv.modules.byTestType, testType(mod));
    const tt = testType(mod);
    if (tt === "api") inc(inv.constructs, "module:api");
    if (tt === "db") inc(inv.constructs, "module:db");
    if (tt === "non-web") inc(inv.constructs, "module:non-web");
    if (tt === "xml/json payload") inc(inv.constructs, "module:xml/json");
    for (const a of Object.values(mod.attrs ?? {})) {
      if (tt !== "web") continue;
      const k = identKind(a.props);
      inc(inv.modules.byIdentification, k);
      if (k === "index") inc(inv.constructs, "ident:index");
      if (k === "image") inc(inv.constructs, "ident:image");
      if (k === "anchor") inc(inv.constructs, "ident:anchor");
      const pm = pegaMarker(a.props);
      if (pm) inc(inv.platform, pm);
    }
  }
  inv.modules.used = usedModules.size;
  inv.modules.list = [...usedModules].map((id) => { const m = model.modules[id]; return { name: m.name, type: m.type, engine: m.engine, specialExecutionTask: m.specialExecutionTask, testType: testType(m), attributes: Object.keys(m.attrs ?? {}).length }; }).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  if (objects) {
    for (const o of objects.values()) inc(inv.objectTypes, o.type ?? "?");
    const n = (re) => Object.entries(inv.objectTypes).filter(([k]) => re.test(k)).reduce((s, [, v]) => s + v, 0);
    inv.context = { requirements: n(/^Requirement$/i), requirementSets: n(/^RequirementSet$/i), recoveryScenarios: n(/Recovery/i), cleanupScenarios: n(/CleanUp|Cleanup/i), testCaseDesign: n(/^TestSheet$|^Instance$|^Class$/i), libraries: n(/Library/i) };
  } else inv.context = "unknown: built from model.json, which holds no Requirements or Recovery scenarios. Impact: no @req tags and no Recovery handlers can be planned; run the inventory on the snapshot to get them.";

  const pegaHits = (inv.platform["pega-constellation"] ?? 0) + (inv.platform["pega-traditional"] ?? 0);
  inv.platformGuess = pegaHits === 0 ? (inv.platform["pega-login"] ? "pega (UI type unknown)" : "generic web") : (inv.platform["pega-constellation"] ?? 0) >= (inv.platform["pega-traditional"] ?? 0) ? "pega-constellation" : "pega-traditional";
  // What the generator in this plugin version actually leaves unresolved: measured by generating in memory, not assumed.
  const gen = { unresolvedItems: 0, byCategory: {}, testsWithUnresolved: 0, error: null };
  try {
    const built = buildProject(model, {});
    for (const t of built.ledgerTests) {
      if (t.unresolved?.length) gen.testsWithUnresolved++;
      for (const u of t.unresolved ?? []) { gen.unresolvedItems++; inc(gen.byCategory, unresolvedCategory(u)); }
    }
  } catch (e) { gen.error = String(e.message); }
  inv.generatorToday = gen;
  inv.coverage = Object.entries(inv.constructs).sort().map(([k, count]) => ({ construct: k, count, unresolvedToday: gen.error ? "unknown" : gen.byCategory[k] ?? 0, planned: COVERAGE[k]?.[1] ?? "unknown" }));
  for (const [k, n] of Object.entries(gen.byCategory)) if (!inv.constructs[k]) inv.coverage.push({ construct: k, count: "—", unresolvedToday: n, planned: COVERAGE[k]?.[1] ?? "completion loop" });
  const runnable = inv.testcases.ready - inv.testcases.sandboxOrPersonal.filter((s) => model.tests.find((t) => t.id === s.id && !t.isTemplate && !t.manual && !t.disabled)).length;
  // Basis measured on the PLR lab (2026-11-09): Playwright 19 tests in 3.2 min headless at 1 worker; Tosca 17 TestCases in 16 min. Recalibrate on the client app.
  inv.estimate = { runnableTests: runnable, minutesPerFullRunAtWorkers1: Math.ceil(runnable * 0.2), toscaMinutes: Math.ceil(runnable * 0.95), basis: "PLR lab measurement: about 0.2 min per Playwright test and 0.95 min per Tosca TestCase; recalibrate on the client application" };
  return inv;
}

export function unresolvedCategory(u) {
  const m = /ActionMode (\w+)/.exec(u); if (m) return `action:${m[1]}`;
  // Unknown tokens keep their own name, so the inventory says which expression needs work.
  const e = /expression \{(\w+)/i.exec(u); if (e) return `token:${e[1].toUpperCase()}`;
  if (/value condition|condition "/.test(u)) return "condition:step/value";
  if (/repetition/.test(u)) return "repetition:step/folder";
  if (/identification/.test(u)) return "ident:missing";
  if (/API/.test(u)) return "module:api";
  if (/module/.test(u)) return "module:missing";
  return "other";
}

export function inventoryMarkdown(inv) {
  const L = [];
  const t = inv.testcases;
  L.push(`# Tosca inventory${inv.workspace ? `: ${inv.workspace}` : ""}`, "", "Read-only. Counts what the scope uses and what the plugin does with it. \"unknown\" means the signal could not be read, never a guess.", "");
  const inLists = inv.executionLists.reduce((n, l) => n + l.tests, 0);
  L.push("## TestCases", "", `Reconciliation: ${t.total} in scope = ${t.templateDefinition} template definition(s) + ${t.manual} manual + ${t.disabled} disabled + ${t.ready} ready; of the ready ones ${t.sandboxOrPersonal.length} in a sandbox/personal folder and ${t.notInExecutionList.length} in no ExecutionList (ExecutionList entries: ${inLists}). Runnable after exclusions: ${inv.estimate.runnableTests}.`, "", "| State | Count |", "|---|---|", `| Total | ${t.total} |`, `| Ready (automated, enabled) | ${t.ready} |`, `| Manual | ${t.manual} |`, `| Disabled | ${t.disabled} |`, `| Template definitions (not migrated; their instances are) | ${t.templateDefinition} |`, `| In a sandbox or personal folder (excluded unless confirmed) | ${t.sandboxOrPersonal.length} |`, `| In a status folder (e.g. InReview) | ${t.statusFolder.length} |`, `| In no ExecutionList (no configuration; TCPs may be missing) | ${t.notInExecutionList.length} |`, "");
  if (t.sandboxOrPersonal.length) { L.push("Sandbox or personal:", ""); for (const s of t.sandboxOrPersonal) L.push(`- ${s.name} (\`${s.path}\`)`); L.push(""); }
  if (t.statusFolder.length) { L.push(`Status folders: ${[...new Set(t.statusFolder.map((s) => s.folder))].join(", ")} (${t.statusFolder.length} TestCases). Recorded as a status, not used as a test path.`, ""); }
  L.push("## Platform and test types", "", `Platform: **${inv.platformGuess}** (identification markers: ${JSON.stringify(inv.platform)}).`, "", "| Test type (modules used) | Count |", "|---|---|", ...Object.entries(inv.modules.byTestType).map(([k, v]) => `| ${k} | ${v} |`), "", "| Web identification (module attributes) | Count |", "|---|---|", ...Object.entries(inv.modules.byIdentification).map(([k, v]) => `| ${k} | ${v} |`), "");
  L.push("## Failure and retry settings (effective per TestCase × configuration)", "", "| Setting | Values (count) |", "|---|---|", ...Object.entries(inv.failureSettings).map(([k, v]) => `| ${k} | ${Object.entries(v).map(([a, b]) => `${a} (${b})`).join("; ")} |`), "", "These decide the assertion style (hard or soft) and the comparison category \"Tosca passed after retry\".", "");
  L.push("## Construct coverage (what the generator does with each Tosca construct)", "", `Measured by generating in memory with this plugin version: ${inv.generatorToday.error ? `failed (${inv.generatorToday.error})` : `${inv.generatorToday.unresolvedItems} unresolved items in ${inv.generatorToday.testsWithUnresolved} TestCases`}. Test types count Modules used, not TestCases.`, "", "| Construct | Uses | Not converted automatically today | What happens |", "|---|---|---|---|", ...inv.coverage.map((c) => `| ${c.construct} | ${c.count} | ${c.unresolvedToday} | ${c.unresolvedToday ? "finished in the completion loop, with evidence" : "converted automatically"} |`), "", `Tokens used: ${Object.entries(inv.tokens).map(([k, v]) => `${k} ${v}`).join(", ")}.`, "");
  if (inv.tcpGaps.length) { L.push("## Configuration parameters missing (would fail at run time)", ""); for (const g of inv.tcpGaps) L.push(`- **${g.test}** in ${g.context}: ${g.missing.join(", ")}`); L.push(""); }
  L.push("## ExecutionLists", "", "| ExecutionList | TestCases |", "|---|---|", ...inv.executionLists.map((l) => `| ${l.name} | ${l.tests} |`), "");
  L.push("## Context objects", "", typeof inv.context === "string" ? inv.context : `Requirements ${inv.context.requirements} · RequirementSets ${inv.context.requirementSets} · Recovery ${inv.context.recoveryScenarios} · CleanUp ${inv.context.cleanupScenarios} · TestCase-Design ${inv.context.testCaseDesign} · Libraries ${inv.context.libraries}`, "");
  L.push("## Estimate", "", `${inv.estimate.runnableTests} runnable TestCases. A full Playwright run at 1 worker takes about ${inv.estimate.minutesPerFullRunAtWorkers1} min (1 run + 2 repetitions with \`--run --stability 2\` about ${inv.estimate.minutesPerFullRunAtWorkers1 * 3} min; mutation: \`risk\` about ${Math.max(1, Math.ceil(inv.estimate.runnableTests * 0.25))} min, one mutant per test; \`all\` about 0.25 min per check); the Tosca run about ${inv.estimate.toscaMinutes} min (${inv.estimate.basis}). Run long steps in the background.`, "");
  return L.join("\n");
}
