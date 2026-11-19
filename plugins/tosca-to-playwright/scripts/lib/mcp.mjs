// Minimal MCP client for Tosca Commander's local MCP server (streamable HTTP, JSON-RPC).
// Read-only by construction: the extractor only calls the read tools listed in READ_TOOLS.
// The token comes from the environment and is never printed, logged or written to disk.

export const READ_TOOLS = new Set([
  "get_workspace_info", "get_object_info", "get_attributes", "list_assets",
  "get_automation_object", "list_test_configuration_parameters", "list_available_tasks",
]);

function parseBody(text, contentType) {
  if (/text\/event-stream/i.test(contentType || "")) {
    let last = null;
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        const d = line.slice(5).trim();
        if (d) { try { last = JSON.parse(d); } catch { /* ignore keep-alives */ } }
      }
    }
    return last;
  }
  return text.trim() ? JSON.parse(text) : null;
}

// Tool results arrive as MCP content; Tosca returns JSON inside text content.
export function toolPayload(result) {
  if (!result) return null;
  if (result.structuredContent !== undefined) return result.structuredContent;
  const texts = (result.content || []).filter((c) => c.type === "text").map((c) => c.text);
  if (texts.length === 0) return null;
  const joined = texts.join("");
  try { return JSON.parse(joined); } catch { return { text: joined }; }
}

export class McpClient {
  constructor({ url, token, paceMs = 50, timeoutMs = 120000, fetchImpl = globalThis.fetch }) {
    if (!url) throw new Error("MCP url missing");
    this.url = url;
    this.token = token;
    this.paceMs = paceMs;
    this.timeoutMs = timeoutMs;
    this.fetch = fetchImpl;
    this.sessionId = null;
    this.protocol = null;
    this.nextId = 1;
    this.calls = 0;
  }

  async rpc(method, params, expectReply = true) {
    const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };
    if (this.token) headers.authorization = `Bearer ${this.token}`;
    if (this.sessionId) headers["mcp-session-id"] = this.sessionId;
    if (this.protocol) headers["mcp-protocol-version"] = this.protocol;
    const body = expectReply ? { jsonrpc: "2.0", id: this.nextId++, method, params } : { jsonrpc: "2.0", method, params };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), this.timeoutMs);
    let res;
    try {
      res = await this.fetch(this.url, { method: "POST", headers, body: JSON.stringify(body), signal: ctrl.signal });
    } catch (e) {
      throw new Error(`MCP ${method}: ${e.name === "AbortError" ? `no answer within ${this.timeoutMs} ms (Commander busy or closed?)` : "connection failed (is Commander open with the MCP add-in on this port?)"}`);
    } finally {
      clearTimeout(t);
    }
    const sid = res.headers.get("mcp-session-id");
    if (sid) this.sessionId = sid;
    if (res.status === 401 || res.status === 403) throw new Error(`MCP ${method}: HTTP ${res.status} (token missing or not accepted)`);
    const text = await res.text();
    if (!expectReply) return null;
    if (!res.ok) throw new Error(`MCP ${method}: HTTP ${res.status}`);
    const msg = parseBody(text, res.headers.get("content-type"));
    if (!msg) throw new Error(`MCP ${method}: empty answer`);
    if (msg.error) throw new Error(`MCP ${method}: ${msg.error.message || JSON.stringify(msg.error)}`);
    return msg.result;
  }

  async connect() {
    const init = await this.rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "tosca-to-playwright", version: "0.1.0" } });
    this.protocol = init?.protocolVersion || "2025-06-18";
    this.server = init?.serverInfo || null;
    await this.rpc("notifications/initialized", undefined, false);
    return init;
  }

  async call(tool, args = {}) {
    if (!READ_TOOLS.has(tool)) throw new Error(`refusing non-read tool ${tool}: the extractor only reads`);
    if (this.paceMs) await new Promise((r) => setTimeout(r, this.paceMs));
    this.calls++;
    const result = await this.rpc("tools/call", { name: tool, arguments: args });
    const payload = toolPayload(result);
    if (result?.isError) {
      const m = typeof payload === "string" ? payload : payload?.text || payload?.error || JSON.stringify(payload);
      throw new Error(`${tool}: ${m}`);
    }
    return payload;
  }
}
