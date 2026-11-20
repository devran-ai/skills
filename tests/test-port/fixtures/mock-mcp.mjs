// Mock of Tosca Commander's MCP server (streamable HTTP, JSON-RPC), shaped after the captured 26.1.2
// tool schemas. Only the read tools the extractor uses are implemented. Answers tools/call as SSE.
import { createServer } from "node:http";

export function startMockMcp({ ws, token, port = 0, failAfter = Infinity }) {
  const o = ws.objects;
  let calls = 0;
  const brief = (id) => ({ surrogateId: id, type: o[id].type, name: o[id].name, nodePath: o[id].nodePath });
  const resolve = (ident) => o[ident] ? ident : Object.keys(o).find((k) => o[k].nodePath === ident) ?? null;
  const inheritedTcps = (id) => {
    const out = [];
    const local = new Set();
    for (let cur = id, first = true; cur; cur = o[cur].parent, first = false) {
      for (const p of ws.tcps[cur] || []) {
        if (out.some((x) => x.name === p.name)) continue;
        out.push({ ...p, isReadonly: false, visible: true, allowedValues: null, isLocal: first, sourceId: first ? null : cur });
      }
      void local;
    }
    // ExecutionEntry: parameters of the linked TestCase's folder chain come after the list chain.
    return out;
  };
  const tools = {
    get_workspace_info: () => ws.workspace,
    // Shape as observed on 26.1.2 (2026-11-09): { result: [ { object, parent, children, references, missingValues, nextOffset } ] }.
    get_object_info: ({ identifiers, include_parent_and_children, limit = 200, offset = 0 }) => ({
      result: identifiers.map((ident) => {
        const id = resolve(ident);
        if (!id) return { surrogateId: ident, error: "Object not found" };
        const obj = brief(id);
        if (o[id].type === "XTestStepValue") obj.value = o[id].value;
        if (!include_parent_and_children) return obj;
        const r = { object: obj, parent: o[id].parent ? brief(o[id].parent) : null, children: o[id].children.slice(offset, offset + limit).map(brief) };
        if (offset + limit < o[id].children.length) r.nextOffset = offset + limit;
        const refs = Object.entries(o[id].references).filter(([, v]) => o[v]);
        if (refs.length) r.references = Object.fromEntries(refs.map(([k, v]) => [k, brief(v)]));
        if (o[id].type === "XTestStep") r.missingValues = [];
        return r;
      }),
    }),
    get_attributes: ({ identifiers }) => ({
      objects: identifiers.map((ident) => {
        const id = resolve(ident);
        if (!id) return { surrogateId: ident, error: "Object not found" };
        const attrs = Object.entries(o[id].attributes).map(([name, value]) => ({ name, value: String(value), isReadonly: false, valueType: "string" }));
        attrs.push({ name: "Name", value: o[id].name, isReadonly: false, valueType: "string" });
        return { surrogateId: id, attributes: attrs };
      }),
    }),
    list_assets: ({ assetType, root, limit = 200, offset = 0 }) => {
      const start = root ? resolve(root) : ws.root;
      const all = [];
      const walk = (id) => { if (o[id].type.toLowerCase() === assetType.toLowerCase()) all.push(brief(id)); o[id].children.forEach(walk); };
      walk(start);
      return { assetType, total: all.length, assets: all.slice(offset, offset + limit), ...(offset + limit < all.length ? { nextOffset: offset + limit } : {}) };
    },
    get_automation_object: ({ identifier }) => {
      const id = resolve(identifier);
      if (!id || o[id].type !== "XModule") throw new Error("not an XModule");
      // Real server: the serialised module as a Json.NET string with $values containers.
      const toNet = (m) => ({ $type: "Tricentis.Automation.Contract.Module", Name: m.Name, Surrogate: m.Surrogate, XParams: { $values: (m.Params || []).map((p) => ({ ParamType: 8, Name: p.Name, Value: p.Value })) }, ChildModules: { $values: (m.Attributes || []).map(toNet) } });
      const a = o[id].automation;
      const withSur = a ? { ...a, Surrogate: id, Attributes: (a.Attributes || []).map((x) => ({ ...x, Surrogate: Object.keys(o).find((k) => o[k].parent === id && o[k].name === x.Name) })) } : { Name: o[id].name, Surrogate: id };
      return { module: brief(id), automationObjects: JSON.stringify(toNet(withSur)) };
    },
    list_test_configuration_parameters: ({ identifiers, includeInherited = true }) => ({
      objects: identifiers.map((ident) => {
        const id = resolve(ident);
        if (!id) return { surrogateId: ident, error: "Object not found" };
        const params = inheritedTcps(id);
        return { surrogateId: id, parameters: includeInherited ? params : params.filter((p) => p.isLocal) };
      }),
    }),
  };
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.headers.authorization !== `Bearer ${token}`) { res.writeHead(401).end(); return; }
      const msg = JSON.parse(body);
      if (msg.id === undefined) { res.writeHead(202).end(); return; }
      const reply = (result) => {
        const payload = JSON.stringify({ jsonrpc: "2.0", id: msg.id, result });
        if (msg.method === "tools/call") { res.writeHead(200, { "content-type": "text/event-stream", "mcp-session-id": "S1" }); res.end(`event: message\ndata: ${payload}\n\n`); }
        else { res.writeHead(200, { "content-type": "application/json", "mcp-session-id": "S1" }); res.end(payload); }
      };
      if (msg.method === "initialize") return reply({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "Tosca Commander MCP (mock)", version: "26.1.2.0" } });
      if (msg.method === "tools/call") {
        if (++calls > failAfter) { res.destroy(); return; }
        const fn = tools[msg.params.name];
        if (!fn) return reply({ isError: true, content: [{ type: "text", text: `unknown tool ${msg.params.name}` }] });
        try { return reply({ content: [{ type: "text", text: JSON.stringify(fn(msg.params.arguments || {})) }] }); }
        catch (e) { return reply({ isError: true, content: [{ type: "text", text: e.message }] }); }
      }
      reply({});
    });
  });
  return new Promise((r) => server.listen(port, "127.0.0.1", () => r({ server, url: `http://127.0.0.1:${server.address().port}/mcp`, calls: () => calls })));
}
