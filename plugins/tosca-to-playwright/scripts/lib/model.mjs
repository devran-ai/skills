// Build the canonical migration model from a snapshot folder. Pure and offline.
// Unknown or unverified constructs become `unresolved` items on the affected test only.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const PARAM_KEYS = ["Engine", "ExplicitName", "Id", "Tag", "Name", "InnerText", "ClassName", "CssSelector", "XPath", "Title", "Url", "Href", "Type", "Value", "Index", "ConstraintIndex", "TestId", "data-testid", "AriaLabel", "aria-label", "Role", "Label", "Placeholder", "SelfHealing"];
const TRUE = (v) => v === true || /^(true|yes|1)$/i.test(String(v ?? "").trim());
const attr = (rec, ...names) => { for (const n of names) { const a = rec?.attributes?.[n]; if (a && a.value !== undefined && a.value !== null && a.value !== "") return a.value; } return undefined; };
const sha = (v) => createHash("sha256").update(typeof v === "string" ? v : JSON.stringify(v)).digest("hex").slice(0, 16);
const refId = (rec, re) => { for (const [role, v] of Object.entries(rec?.references || {})) if (re.test(role)) { const r = Array.isArray(v) ? v[0] : v; return r?.surrogateId ?? r?.id ?? null; } return null; };

export function loadSnapshot(dir) {
  const objects = new Map();
  for (const f of readdirSync(join(dir, "objects")).filter((f) => f.endsWith(".json"))) {
    const o = JSON.parse(readFileSync(join(dir, "objects", f), "utf8"));
    objects.set(String(o.id), o);
  }
  const modules = new Map();
  if (existsSync(join(dir, "modules"))) for (const f of readdirSync(join(dir, "modules")).filter((f) => f.endsWith(".json"))) modules.set(f.replace(/\.json$/, ""), JSON.parse(readFileSync(join(dir, "modules", f), "utf8")));
  const tcps = existsSync(join(dir, "tcps.json")) ? JSON.parse(readFileSync(join(dir, "tcps.json"), "utf8")) : {};
  const snapshot = existsSync(join(dir, "snapshot.json")) ? JSON.parse(readFileSync(join(dir, "snapshot.json"), "utf8")) : null;
  return { objects, modules, tcps, snapshot };
}

// get_automation_object returns the serialised XModule as a Json.NET string ($id/$type/$values); field 2026-11-09.
function parseAutomation(auto) {
  let a = auto?.automationObjects ?? auto;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { return null; } }
  return a && typeof a === "object" ? a : null;
}
const vals = (x) => (Array.isArray(x) ? x : Array.isArray(x?.$values) ? x.$values : []);
// Params of the serialised module node whose Surrogate is `id` (falls back to name).
function paramsBySurrogate(node, id, name, depth = 0) {
  if (!node || depth > 20) return null;
  if ((id && node.Surrogate === id) || (!id && name && node.Name === name)) {
    const out = {};
    for (const p of vals(node.XParams)) if (p?.Name != null) out[p.Name] = p.Value;
    return out;
  }
  for (const c of vals(node.ChildModules)) { const r = paramsBySurrogate(c, id, name, depth + 1); if (r) return r; }
  return null;
}
// Search a serialised automation object for identification parameters of a named element.
function findParams(node, wantName, depth = 0) {
  if (!node || typeof node !== "object" || depth > 12) return null;
  const name = node.Name ?? node.name;
  if (wantName == null || name === wantName) {
    const out = {};
    for (const k of PARAM_KEYS) if (node[k] != null && typeof node[k] !== "object") out[k] = node[k];
    for (const list of [node.Params, node.params, node.Properties, node.properties, node.XParams, node.TechnicalProperties]) {
      if (Array.isArray(list)) for (const p of list) { const n = p?.Name ?? p?.name; if (n != null && p.Value !== undefined) out[n] = p.Value ?? p.value; else if (n != null && p.value !== undefined) out[n] = p.value; }
    }
    if (Object.keys(out).length && (wantName == null || name === wantName)) return out;
  }
  for (const v of Array.isArray(node) ? node : Object.values(node)) {
    if (v && typeof v === "object") { const r = findParams(v, wantName, depth + 1); if (r) return r; }
  }
  return null;
}

function identification(rec, automation, name, get) {
  const out = {};
  // XParam children (field: XModule and XModuleAttribute carry their technical parameters as XParam objects).
  if (get) for (const c of rec?.children || []) { if (/XParam/i.test(c.type || "")) { const pr = get(c.id); const v = pr?.attributes?.Value?.value ?? pr?.attributes?.ParamValue?.value; if (v !== undefined && v !== "") out[c.name] = v; } }
  const parsed = parseAutomation(automation);
  const bySur = parsed ? paramsBySurrogate(parsed, rec?.id, name) : null;
  if (bySur) for (const [k, v] of Object.entries(bySur)) if (!(k in out) && v !== "" && v != null) out[k] = v;
  // The record's own attributes fill gaps only: technical parameters (XParams, the automation object) win, and the
  // record's Name is the Tosca display name of the object, never its identification.
  for (const k of PARAM_KEYS) { if (k === "Name" || k in out) continue; const v = attr(rec, k); if (v !== undefined && typeof v !== "object") out[k] = v; }
  const xp = rec?.attributes?.XParams?.value;
  if (Array.isArray(xp)) {
    for (const p of xp) if (p?.Name) out[p.Name] = p.Value;
  } else if (xp && typeof xp === "object") {
    Object.assign(out, xp);
  }
  const fromAuto = !bySur && automation && !automation.error ? { ...(findParams(parsed ?? automation, name) || {}) } : null;
  // A "Name" found by name in the automation object is the display name again, unless a technical parameter set it.
  if (fromAuto && !("Name" in out) && fromAuto.Name !== undefined && String(fromAuto.Name) === String(name ?? attr(rec, "Name") ?? "")) delete fromAuto.Name;
  return { ...(fromAuto || {}), ...out };
}

export function buildModel(snap) {
  const { objects, modules, tcps } = snap;
  const get = (id) => objects.get(String(id));
  const unresolvedAll = [];
  const moduleOut = {}, blockOut = {};

  function moduleModel(id) {
    if (!id) return null;
    if (moduleOut[id]) return moduleOut[id];
    const rec = get(id);
    if (!rec) return null;
    const auto = modules.get(String(id).replace(/[^A-Za-z0-9._-]/g, "_"));
    const attrs = {};
    const walk = (r, parentAttrId) => {
      for (const c of r?.children || []) {
        const cr = get(c.id);
        if (!cr || !/ModuleAttribute/i.test(cr.type || "")) continue;
        attrs[cr.id] = { id: cr.id, name: cr.name, parentId: parentAttrId, pathType: attr(cr, "PathType"), interfaceType: attr(cr, "InterfaceType"), businessType: attr(cr, "BusinessType"), cardinality: attr(cr, "Cardinality"), defaultActionMode: attr(cr, "DefaultActionMode"), defaultDataType: attr(cr, "DefaultDataType"), props: identification(cr, auto, cr.name, get) };
        walk(cr, cr.id);
      }
    };
    walk(rec, null);
    const mprops = identification(rec, auto, rec.name, get);
    moduleOut[id] = { id, name: rec.name, nodePath: rec.nodePath, type: rec.type, props: { ...mprops, IsRequest: attr(rec, "IsRequest") }, method: attr(rec, "Method") ?? null, resource: attr(rec, "Resource") ?? null, isRequest: /^true$/i.test(String(attr(rec, "IsRequest") ?? "")), engine: attr(rec, "Engine") ?? mprops.Engine ?? null, specialExecutionTask: mprops.SpecialExecutionTask ?? attr(rec, "SpecialExecutionTask") ?? null, isTBox: /^true$/i.test(String(attr(rec, "IsTBoxModule") ?? "")), attrs, automationMissing: !auto || !!auto?.error };
    return moduleOut[id];
  }

  function valueModel(rec, owner) {
    const attrId = refId(rec, /attribute/i);
    const raw = rec.value ?? attr(rec, "Value");
    const v = {
      id: rec.id, name: rec.name, attrId,
      actionMode: attr(rec, "ActionModeToUse", "ActionMode") ?? null,
      value: raw ?? "",
      dataType: attr(rec, "DataType") ?? null,
      operator: /^(none|)$/i.test(String(attr(rec, "Operator") ?? "")) ? null : attr(rec, "Operator"),
      property: attr(rec, "ActionProperty") ?? null,
      condition: attr(rec, "Condition") ?? null,
      disabled: TRUE(attr(rec, "Disabled")),
      children: [],
    };
    for (const c of rec.children || []) { const cr = get(c.id); if (cr && /TestStepValue/i.test(cr.type || "")) v.children.push(valueModel(cr, owner)); }
    return v;
  }

  function stepNodes(rec, test) {
    const out = [];
    for (const c of rec.children || []) {
      const cr = get(c.id);
      if (!cr) { out.push({ kind: "unresolved", id: c.id, name: c.name, reason: `object ${c.type ?? ""} not in snapshot` }); continue; }
      const type = cr.type || "";
      const disabled = TRUE(attr(cr, "Disabled"));
      const condition = attr(cr, "Condition") ?? null;
      if (/^XTestStep$|^TestStep$/i.test(type)) {
        const modId = refId(cr, /module/i);
        const mod = moduleModel(modId);
        const values = (cr.children || []).map((x) => get(x.id)).filter((x) => x && /TestStepValue/i.test(x.type || "")).map((x) => valueModel(x, cr));
        out.push({ kind: "step", id: cr.id, name: cr.name, moduleId: mod?.id ?? null, moduleMissing: !mod, values, condition, repetition: attr(cr, "Repetition") ?? null, disabled });
      } else if (/FolderReference|ReusedItem|Reference$/i.test(type)) {
        let blockId = refId(cr, /reused|block|item|target/i);
        let matchedByName = false;
        if (!blockId && !(cr.children || []).length) {
          // Field 26.1.2: an empty reference carries no link to its block. Match a Reusable TestStepBlock by name: exact, else a unique "... - <name>" suffix.
          const blocks = [...objects.values()].filter((o) => /ReuseableTestStepBlock|ReusableTestStepBlock/i.test(o.type || ""));
          const exact = blocks.filter((b) => b.name === cr.name);
          const suffix = blocks.filter((b) => String(b.name).endsWith(` - ${cr.name}`) || String(b.name).endsWith(`-${cr.name}`));
          const hit = exact.length === 1 ? exact[0] : exact.length === 0 && suffix.length === 1 ? suffix[0] : null;
          if (hit) { blockId = hit.id; matchedByName = true; }
        }
        const params = {};
        for (const x of cr.children || []) { const xr = get(x.id); if (xr && /Parameter/i.test(xr.type || "")) params[xr.name] = xr.value ?? attr(xr, "Value") ?? ""; }
        const bp = attr(cr, "BusinessParameters");
        if (bp && typeof bp === "object") Object.assign(params, bp);
        if (!(blockId && get(blockId)) && (cr.children || []).some((x) => !/Parameter/i.test(x.type || ""))) {
          // Field 26.1.2: MCP gives no link to the reused block; the reference carries the block's steps as children. Expand them in place.
          out.push({ kind: "folder", id: cr.id, name: cr.name, condition, disabled, reused: true, children: stepNodes(cr, test) });
          continue;
        }
        if (blockId && get(blockId)) blockModel(blockId);
        out.push({ kind: "block", id: cr.id, name: cr.name, blockId: blockId && get(blockId) ? blockId : null, params, condition, disabled, matchedByName, ...(blockId && get(blockId) ? {} : { reason: "reused block not in snapshot (extract its library folder too)" }) });
      } else if (/^(TestStepFolder|TCFolder|Folder)$/i.test(type)) {
        out.push({ kind: "folder", id: cr.id, name: cr.name, condition, disabled, children: stepNodes(cr, test) });
      } else if (/^TestCaseControlFlowItem$/i.test(type) && /^(If|While|Do)$/i.test(cr.name || "")) {
        // Field 26.1.2: If/While/Do items with TestCaseControlFlowFolder children named Condition, Then, Else, Loop.
        const branches = {};
        for (const c of cr.children || []) { const fr = get(c.id); if (fr && /ControlFlowFolder/i.test(fr.type || "")) branches[fr.name] = { disabled: TRUE(attr(fr, "Disabled")), nodes: stepNodes(fr, test) }; }
        const max = Number(attr(cr, "MaximumRepetitions") ?? "") || 30;
        out.push({ kind: "flow", id: cr.id, name: cr.name, flow: String(cr.name).toLowerCase(), maxRepetitions: max, branches, disabled, condition });
      } else if (/If|Else|While|Do|Loop|ControlFlow|Statement/i.test(type)) {
        out.push({ kind: "unresolved", id: cr.id, name: cr.name, reason: `control flow ${type} (condition/loop): convert with review`, children: stepNodes(cr, test), condition });
      } else if (/Recovery|Clean/i.test(type)) {
        out.push({ kind: "note", id: cr.id, name: cr.name, reason: `${type}: Tosca recovery/cleanup has no 1:1 target; mapped to a fixture note, never to retries` });
      } else if (!/TestStepValue|Parameter|Log/i.test(type)) {
        out.push({ kind: "unresolved", id: cr.id, name: cr.name, reason: `unsupported item type ${type}` });
      }
    }
    return out;
  }

  function blockModel(id) {
    if (blockOut[id]) return blockOut[id];
    const rec = get(id);
    blockOut[id] = { id, name: rec.name, nodePath: rec.nodePath, params: [], steps: [] };
    const params = [];
    for (const c of rec.children || []) { const cr = get(c.id); if (cr && /Parameter/i.test(cr.type || "")) params.push({ name: cr.name, default: cr.value ?? attr(cr, "Value") ?? "" }); }
    blockOut[id].params = params;
    blockOut[id].steps = stepNodes(rec, null);
    return blockOut[id];
  }

  // Configurations: effective TCP set per ExecutionList (closest wins, already resolved by the server with includeInherited).
  const configs = [];
  const testConfigs = {};
  for (const rec of objects.values()) {
    if (!/^ExecutionList$/i.test(rec.type || "")) continue;
    const params = {};
    for (const p of Array.isArray(tcps[rec.id]) ? tcps[rec.id] : []) if (!(p.name in params) || p.isLocal) params[p.name] = { value: p.value, type: p.valueType ?? null, source: p.isLocal ? "local" : p.sourceId ?? "inherited" };
    const cfg = { id: rec.id, name: rec.name, nodePath: rec.nodePath, params, error: tcps[rec.id]?.error ?? null };
    configs.push(cfg);
    const entries = [];
    const walk = (r) => { for (const c of r.children || []) { const cr = get(c.id); if (!cr) continue; if (/ExecutionEntry$/i.test(cr.type || "")) entries.push(cr); else walk(cr); } };
    walk(rec);
    for (const e of entries) {
      const tc = refId(e, /testcase/i);
      if (!tc) continue;
      const entryParams = Array.isArray(tcps[e.id]) ? tcps[e.id].filter((p) => p.isLocal) : [];
      (testConfigs[tc] ||= []).push({ configId: cfg.id, entryId: e.id, entryOverrides: Object.fromEntries(entryParams.map((p) => [p.name, { value: p.value, type: p.valueType }])) });
    }
  }

  const tests = [];
  for (const rec of objects.values()) {
    if (!/^TestCase$/i.test(rec.type || "")) continue;
    const parent = rec.parent?.id ? get(rec.parent.id) : null;
    const template = parent && /TemplateInstance|Instance/i.test(parent.type || "") ? { instanceId: parent.id, instanceName: parent.name, templateId: refId(parent, /template/i) } : null;
    const steps = stepNodes(rec, rec);
    const unresolved = [];
    const collect = (nodes) => { for (const n of nodes) { if (n.kind === "flow") for (const b of Object.values(n.branches)) collect(b.nodes); if (n.kind === "unresolved") unresolved.push({ id: n.id, name: n.name, reason: n.reason }); if (n.kind === "step" && n.moduleMissing) unresolved.push({ id: n.id, name: n.name, reason: "module not in snapshot" }); if (n.kind === "block" && n.reason) unresolved.push({ id: n.id, name: n.name, reason: n.reason }); if (n.children) collect(n.children); } };
    collect(steps);
    const ownTcps = Array.isArray(tcps[rec.id]) ? Object.fromEntries(tcps[rec.id].map((p) => [p.name, { value: p.value, type: p.valueType ?? null }])) : {};
    const t = {
      id: rec.id, name: rec.name, nodePath: rec.nodePath,
      key: template ? `tosca:row:${template.instanceId}:${template.instanceName}:${rec.name}` : `tosca:tc:${rec.id}`,
      workState: attr(rec, "TestCaseWorkState") ?? null,
      manual: /manual/i.test(String(attr(rec, "AutomationDegree", "TestCaseType") ?? "")) || String(attr(rec, "AutomationDegree") ?? "").trim() === "0",
      isTemplate: TRUE(attr(rec, "IsTemplate")),
      disabled: TRUE(attr(rec, "Disabled")),
      template, steps, unresolved, ownTcps,
      configs: testConfigs[rec.id] ?? [],
    };
    t.sourceHash = sha({ steps: t.steps, ownTcps: t.ownTcps, configs: t.configs, name: t.name, wf: t.workState });
    tests.push(t);
    unresolvedAll.push(...unresolved.map((u) => ({ testId: t.id, ...u })));
  }
  tests.sort((a, b) => String(a.nodePath).localeCompare(String(b.nodePath)));
  redactPlainPasswords({ tests, modules: moduleOut, blocks: blockOut }, (t) => sha({ steps: t.steps, ownTcps: t.ownTcps, configs: t.configs, name: t.name, wf: t.workState }));
  return { format: 1, snapshot: snap.snapshot ? { contentHash: snap.snapshot.contentHash, workspace: snap.snapshot.workspace, consistent: snap.snapshot.consistent } : null, tests, modules: moduleOut, blocks: blockOut, configs, unresolved: unresolvedAll };
}

// M5: a password typed as plain text into a password field never reaches the model, the generated code or git. It
// becomes the secret marker (a step variable), and the test gets a note to rotate it in Tosca.
const PASSWORD_FIELD = /pass(word|wort)?\b|\bpwd\b|wachtwoord|kennwort|mot de passe|contrase(ñ|n)a/i;
export function redactPlainPasswords(model, rehash = null) {
  const walk = (steps, onHit) => { for (const n of steps ?? []) { for (const v of n.values ?? []) { const name = model.modules?.[n.moduleId]?.attrs?.[v.attrId]?.name ?? v.name; const val = String(v.value ?? ""); if (val && val !== "<t2p:secret>" && !/[{}]/.test(val) && /^(Input|Insert)?$/i.test(String(v.actionMode ?? "Input").replace(/^<|>$/g, "")) && PASSWORD_FIELD.test(String(name))) { v.value = "<t2p:secret>"; v.plainPassword = true; onHit(n.name, v.name); } } walk(n.children, onHit); } };
  for (const b of Object.values(model.blocks ?? {})) walk(b.steps, (step, value) => (b.plainPasswords ||= []).push(`${step}/${value}`));
  for (const t of model.tests ?? []) {
    let hit = false;
    walk(t.steps, (step, value) => { hit = true; (t.plainPasswords ||= []).push(`${step}/${value}`); });
    if (hit && rehash) t.sourceHash = rehash(t);
  }
  return model;
}
