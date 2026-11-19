// Read a Tosca Commander scope into a portable snapshot folder through the MCP read tools.
// Resumable: every object is written to its own file, and state.json holds the queue.
// Secrets are never written: Password/Secret values are replaced by a marker.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, renameSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const SKIP_TYPES = /(Log|LogEntry|ExecutionLogs?|TestCaseLogs?|Issue)$/i;
const DEPENDENCY_ROLES = /module|attribute|reused|block|testcase|template|instance|configuration|reference/i;
const SECRET_TYPES = /^(password|secret)$/i;
const SECRET_MARK = "<t2p:secret>";

const fileId = (id) => String(id).replace(/[^A-Za-z0-9._-]/g, "_");
// On Windows a virus scanner or the search indexer can hold the target for a moment (EPERM, EACCES, EBUSY):
// retry the rename briefly, then write the file in place so the snapshot never stops on it.
const BUSY = new Set(["EPERM", "EACCES", "EBUSY"]);
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const writeJson = (p, v) => {
  const text = JSON.stringify(v, null, 1);
  const tmp = `${p}.tmp`;
  writeFileSync(tmp, text);
  for (let attempt = 1; ; attempt++) {
    try { renameSync(tmp, p); return; } catch (e) {
      if (!BUSY.has(e.code)) throw e;
      if (attempt >= 10) { writeFileSync(p, text); try { unlinkSync(tmp); } catch {} return; }
      pause(50 * attempt);
    }
  }
};

function asArray(x) { return Array.isArray(x) ? x : x == null ? [] : [x]; }

// get_object_info returns either a list or { objects: [...] }; each item may carry parent/children/references.
// Real 26.1.2 shape (field, 2026-11-09): { result: [ { object, parent, children, references, missingValues, nextOffset } ] };
// plain resolution returns { result: [ { surrogateId, type, name, nodePath } ] }.
function objectsOf(payload) {
  let list = Array.isArray(payload) ? payload : null;
  for (const k of ["result", "objects", "results", "items"]) if (!list && Array.isArray(payload?.[k])) list = payload[k];
  if (!list) list = payload && typeof payload === "object" ? [payload] : [];
  return list.map((it) => (it && it.object && typeof it.object === "object" ? { ...it.object, parent: it.parent ?? null, children: it.children, references: it.references, missingValues: it.missingValues, nextOffset: it.nextOffset, error: it.error ?? it.object.error } : it));
}

function idOf(o) { return o?.surrogateId ?? o?.id ?? o?.SurrogateId ?? null; }

function refTargets(references) {
  const out = [];
  for (const [role, v] of Object.entries(references || {})) for (const r of asArray(v)) { const id = idOf(r); if (id) out.push({ role, id, type: r.type }); }
  return out;
}

// get_attributes: per object, a list of {name, value, value_type|valueType, ...}. Normalise to a map; redact secrets.
export function normaliseAttributes(entry) {
  const list = entry?.attributes ?? entry?.Attributes ?? (Array.isArray(entry) ? entry : []);
  const map = {};
  const listArr = Array.isArray(list) ? list : Object.entries(list).map(([name, value]) => ({ name, value }));
  for (const a of listArr) {
    if (!a || a.name == null) continue;
    const type = a.value_type ?? a.valueType ?? a.type;
    map[a.name] = { value: a.value, type: type ?? null };
  }
  const dt = map.DataType?.value ?? map.DefaultDataType?.value;
  // A Password value that is only a reference ({CP[...]}, {B[...]}, KeyVault) is not a secret: keep it, the secret is resolved at run time.
  const isRef = (v) => /^\s*\{[A-Za-z]+\[[\s\S]*\]\}\s*$/.test(String(v ?? ""));
  if (SECRET_TYPES.test(String(dt ?? ""))) for (const k of ["Value", "ValueToUse", "DefaultValue"]) if (map[k] && !isRef(map[k].value)) map[k] = { ...map[k], value: SECRET_MARK };
  for (const [k, v] of Object.entries(map)) if (SECRET_TYPES.test(String(v.type ?? ""))) map[k] = { ...v, value: SECRET_MARK };
  return map;
}

function attributeEntries(payload) {
  const list = Array.isArray(payload) ? payload : payload?.objects ?? payload?.results ?? [];
  return list.map((e) => ({ id: idOf(e) ?? e?.identifier, entry: e }));
}

export async function extract({ client, out, scope, log = () => {}, maxObjects = 200000 }) {
  mkdirSync(join(out, "objects"), { recursive: true });
  const statePath = join(out, "state.json");
  let state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : null;
  await client.connect();
  const ws = await client.call("get_workspace_info");
  if (state && state.workspace?.id && ws?.id && state.workspace.id !== ws.id) throw new Error("this snapshot folder belongs to another workspace; use a new --out folder");
  if (!state) {
    const roots = [];
    for (const s of asArray(scope).length ? asArray(scope) : [ws.projectRootId]) {
      const r = objectsOf(await client.call("get_object_info", { identifiers: [String(s)] }))[0];
      if (!r || r.error || !idOf(r)) throw new Error(`scope not found: ${s}${r?.error ? ` (${r.error})` : ""}`);
      roots.push({ id: idOf(r), type: r.type, name: r.name, nodePath: r.nodePath });
    }
    const startCounts = {};
    for (const r of roots) startCounts[r.id] = (await client.call("list_assets", { assetType: "TestCase", root: r.id, limit: 1 }))?.total ?? null;
    state = { version: 1, workspace: { id: ws.id, name: ws.name, mode: ws.mode, projectRootId: ws.projectRootId }, roots, startCounts, queue: roots.map((r) => ({ id: r.id, why: "scope" })), seen: roots.map((r) => r.id), phase: "walk", startedAt: new Date().toISOString() };
    writeJson(statePath, state);
  }
  const seen = new Set(state.seen);
  const save = () => { state.seen = [...seen]; writeJson(statePath, state); };

  // Phase 1: walk the tree and the dependencies it references.
  let n = 0;
  while (state.phase === "walk" && state.queue.length) {
    const { id } = state.queue[0];
    const objPath = join(out, "objects", `${fileId(id)}.json`);
    if (!existsSync(objPath)) {
      let offset = 0, children = [], first = null;
      do {
        let r;
        try { r = objectsOf(await client.call("get_object_info", { identifiers: [id], include_parent_and_children: true, limit: 200, offset }))[0]; }
        catch (e) { if (/connection failed|no answer|HTTP 40[13]/.test(e.message)) throw e; r = { error: e.message }; }
        if (!r || r.error) { first = { surrogateId: id, error: r?.error || "not resolved" }; break; }
        first ??= r;
        children = children.concat(asArray(r.children));
        offset = r.nextOffset ?? null;
      } while (offset != null);
      const rec = {
        id, type: first.type ?? null, name: first.name ?? null, nodePath: first.nodePath ?? null, error: first.error ?? null,
        parent: first.parent ? { id: idOf(first.parent), type: first.parent.type } : null,
        children: children.map((c) => ({ id: idOf(c), type: c.type, name: c.name })),
        references: first.references ?? {}, missingValues: first.missingValues ?? null,
        value: first.type === "XTestStepValue" ? first.value ?? null : undefined,
      };
      writeJson(objPath, rec);
    }
    {
      // Enqueue from the stored record too, so a resume after an interruption misses nothing.
      const rec = JSON.parse(readFileSync(objPath, "utf8"));
      for (const c of rec.children) if (c.id && !seen.has(c.id) && !SKIP_TYPES.test(c.type || "")) { seen.add(c.id); state.queue.push({ id: c.id, why: "child" }); }
      for (const t of refTargets(rec.references)) if (!seen.has(t.id) && DEPENDENCY_ROLES.test(t.role) && !SKIP_TYPES.test(t.type || "")) { seen.add(t.id); state.queue.push({ id: t.id, why: `ref:${t.role}` }); }
    }
    state.queue.shift();
    if (++n % 25 === 0) { save(); log(`walked ${seen.size - state.queue.length}/${seen.size} objects, ${client.calls} calls`); }
    if (seen.size > maxObjects) throw new Error(`more than ${maxObjects} objects; narrow the scope or raise --max-objects`);
  }
  if (state.phase === "walk") { state.phase = "attributes"; state.attrQueue = [...seen]; save(); }

  // Phase 2: attributes, 5 objects per call (the tool's safe batch size).
  while (state.phase === "attributes" && state.attrQueue.length) {
    const batch = state.attrQueue.slice(0, 5).filter((id) => existsSync(join(out, "objects", `${fileId(id)}.json`)));
    if (batch.length) {
      let payload;
      try { payload = await client.call("get_attributes", { identifiers: batch }); }
      catch (e) { if (/connection failed|no answer|HTTP 40[13]/.test(e.message)) throw e; payload = batch.map((id) => ({ surrogateId: id, error: e.message })); }
      const entries = attributeEntries(payload);
      for (let i = 0; i < batch.length; i++) {
        const p = join(out, "objects", `${fileId(batch[i])}.json`);
        const rec = JSON.parse(readFileSync(p, "utf8"));
        const e = entries.find((x) => String(x.id) === String(batch[i]))?.entry ?? entries[i]?.entry;
        rec.attributes = e?.error ? null : normaliseAttributes(e);
        rec.attributesError = e?.error ?? null;
        if (rec.type === "XTestStepValue" && rec.attributes?.Value?.value === SECRET_MARK) rec.value = SECRET_MARK;
        writeJson(p, rec);
      }
    }
    state.attrQueue.splice(0, 5);
    if (++n % 10 === 0) { save(); log(`attributes: ${state.attrQueue.length} objects left`); }
  }
  if (state.phase === "attributes") { state.phase = "modules"; save(); }

  // Phase 3: serialised XModules and Test Configuration Parameters.
  if (state.phase === "modules") {
    const all = readdirSync(join(out, "objects")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(out, "objects", f), "utf8")));
    mkdirSync(join(out, "modules"), { recursive: true });
    for (const m of all.filter((o) => /^XModule$/i.test(o.type || ""))) {
      const p = join(out, "modules", `${fileId(m.id)}.json`);
      if (!existsSync(p)) { try { writeJson(p, await client.call("get_automation_object", { identifier: m.id })); } catch (e) { writeJson(p, { error: String(e.message) }); } }
    }
    const tcpTargets = all.filter((o) => /^(ExecutionList|ExecutionEntry|ExecutionEntryFolder|TestCase|TCFolder|TCProject|ExecutionListFolder|TestCaseFolder)$/i.test(o.type || "")).map((o) => o.id);
    tcpTargets.push(state.workspace.projectRootId);
    const tcps = {};
    for (let i = 0; i < tcpTargets.length; i += 20) {
      let r;
      try { r = await client.call("list_test_configuration_parameters", { identifiers: tcpTargets.slice(i, i + 20), includeInherited: true }); } catch (e) { r = { error: String(e.message) }; }
      for (const o of asArray(r?.objects ?? r)) {
        const id = idOf(o);
        if (!id) continue;
        tcps[id] = o.error ? { error: o.error } : asArray(o.parameters).map((p) => ({ ...p, value: SECRET_TYPES.test(String(p.valueType || "")) ? SECRET_MARK : p.value }));
      }
    }
    writeJson(join(out, "tcps.json"), tcps);
    state.phase = "check"; save();
  }

  // Phase 4: consistency: TestCase counts must not have changed during the read.
  if (state.phase === "check") {
    const endCounts = {};
    for (const r of state.roots) endCounts[r.id] = (await client.call("list_assets", { assetType: "TestCase", root: r.id, limit: 1 }))?.total ?? null;
    const changed = state.roots.filter((r) => state.startCounts[r.id] != null && endCounts[r.id] != null && state.startCounts[r.id] !== endCounts[r.id]);
    const files = readdirSync(join(out, "objects")).filter((f) => f.endsWith(".json")).sort();
    const h = createHash("sha256");
    for (const f of files) { h.update(f); h.update(readFileSync(join(out, "objects", f))); }
    const snapshot = { tool: "tosca-to-playwright", format: 1, workspace: state.workspace, roots: state.roots, objects: files.length, startCounts: state.startCounts, endCounts, consistent: changed.length === 0, server: client.server ?? null, extractedAt: new Date().toISOString(), contentHash: h.digest("hex"), calls: client.calls };
    writeJson(join(out, "snapshot.json"), snapshot);
    state.phase = "done"; save();
    return snapshot;
  }
  return JSON.parse(readFileSync(join(out, "snapshot.json"), "utf8"));
}
