// Environment check: detects, never asks. Prints names of variables, never their values.
// Commander's MCP port is found from the running ToscaCommander process (Windows), not assumed.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir, platform, release, arch } from "node:os";
import { join } from "node:path";
import { McpClient } from "./mcp.mjs";

const WIN = platform() === "win32";
const DEFAULT_PORT = 46248;

// On Windows npm and claude are .cmd shims: run them through cmd.exe with one fixed command line (no user input, no argument splitting).
function run(cmd, args, { timeout = 15000 } = {}) {
  const shim = WIN && !/powershell/i.test(cmd);
  const r = shim
    ? spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", [cmd, ...args].join(" ")], { encoding: "utf8", timeout, windowsHide: true })
    : spawnSync(cmd, args, { encoding: "utf8", timeout, windowsHide: true });
  return { ok: r.status === 0, out: String(r.stdout ?? "").trim(), err: String(r.stderr ?? "").trim() };
}
const version = (cmd, args = ["--version"]) => { const r = run(cmd, args); return r.ok ? r.out.split(/\r?\n/)[0] : null; };
const ps = (script) => run("powershell", ["-NoProfile", "-NonInteractive", "-Command", script]);

// Ports Commander listens on: from the process (Windows), plus overrides.
export function commanderPorts() {
  const out = { process: null, ports: [], how: null };
  if (process.env.T2P_PROBE_PORTS) { out.ports = process.env.T2P_PROBE_PORTS.split(",").map(Number).filter(Boolean); out.how = "T2P_PROBE_PORTS"; return out; }
  if (!WIN) { out.how = "not Windows: Commander does not run here"; return out; }
  const pid = ps("(Get-Process -Name ToscaCommander -ErrorAction SilentlyContinue | Select-Object -First 1).Id");
  if (!pid.ok || !/^\d+$/.test(pid.out)) { out.how = "ToscaCommander.exe is not running"; return out; }
  out.process = Number(pid.out);
  const ports = ps(`Get-NetTCPConnection -State Listen -OwningProcess ${out.process} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty LocalPort -Unique`);
  out.ports = ports.out.split(/\r?\n/).map((s) => Number(s.trim())).filter(Boolean);
  out.how = `listening ports of ToscaCommander (pid ${out.process})`;
  return out;
}

// Probe one URL: is it Tosca's MCP server, and does the token work? Never prints the token.
export async function probeMcp(url, token, timeoutMs = 8000) {
  const c = new McpClient({ url, token, paceMs: 0, timeoutMs });
  try {
    const init = await c.connect();
    let workspace = null, busy = false;
    if (token) {
      try { const ws = await c.call("get_workspace_info"); workspace = ws?.name ?? null; } catch (e) { busy = /no answer/.test(e.message); }
    }
    return { url, mcp: true, auth: token ? "accepted" : "no token set", server: init?.serverInfo?.name ?? null, serverVersion: init?.serverInfo?.version ?? null, workspace, busy };
  } catch (e) {
    if (/HTTP 40[13]/.test(e.message)) return { url, mcp: true, auth: token ? "rejected" : "token required" };
    return { url, mcp: false, reason: /no answer/.test(e.message) ? "no answer (Commander busy with a run, or not MCP)" : "no MCP server" };
  }
}

// M12: the Tosca token travels with every MCP call; plain http is allowed only to this machine.
export function checkMcpUrl(url, { allowInsecure = false } = {}) {
  let u;
  try { u = new URL(url); } catch { throw new Error(`not a URL: the MCP address must look like http://localhost:<port>/mcp`); }
  const loopback = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/i.test(u.hostname);
  if (u.protocol === "http:" && !loopback && !allowInsecure) throw new Error(`the MCP address on another machine (${u.hostname}) uses plain http, which sends the Tosca token unencrypted: use https, or pass --allow-insecure if this network is trusted`);
  return url;
}
export async function resolveMcpUrl(explicit, opts = {}) {
  if (explicit) return checkMcpUrl(explicit, opts);
  if (process.env.T2P_MCP_URL) return checkMcpUrl(process.env.T2P_MCP_URL, opts);
  const { ports } = commanderPorts();
  const token = process.env.MCP_LOCAL_AUTH_TOKEN;
  for (const p of ports) for (const h of ["localhost", "127.0.0.1"]) { const r = await probeMcp(`http://${h}:${p}/mcp`, token, 4000); if (r.mcp) return r.url; }
  return `http://localhost:${DEFAULT_PORT}/mcp`;
}

function browsers() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || (WIN ? join(process.env.LOCALAPPDATA ?? "", "ms-playwright") : platform() === "darwin" ? join(homedir(), "Library", "Caches", "ms-playwright") : join(homedir(), ".cache", "ms-playwright"));
  const downloaded = existsSync(cache) ? readdirSync(cache).filter((d) => /^(chromium|firefox|webkit|chromium_headless_shell)-/.test(d)) : [];
  const candidates = WIN
    ? { msedge: [join(process.env["ProgramFiles(x86)"] ?? "", "Microsoft", "Edge", "Application", "msedge.exe"), join(process.env.ProgramFiles ?? "", "Microsoft", "Edge", "Application", "msedge.exe")], chrome: [join(process.env.ProgramFiles ?? "", "Google", "Chrome", "Application", "chrome.exe"), join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe")] }
    : platform() === "darwin"
      ? { msedge: ["/Applications/Microsoft Edge.app"], chrome: ["/Applications/Google Chrome.app"] }
      : { msedge: ["/opt/microsoft/msedge/msedge"], chrome: ["/opt/google/chrome/chrome"] };
  const installed = Object.entries(candidates).filter(([, ps]) => ps.some((p) => p && existsSync(p))).map(([k]) => k);
  return { cache: existsSync(cache) ? "present" : "absent", downloaded, installedChannels: installed, mirror: process.env.PLAYWRIGHT_DOWNLOAD_HOST ? "PLAYWRIGHT_DOWNLOAD_HOST set" : null };
}

async function registry() {
  const r = run("npm", ["config", "get", "registry"]);
  const url = r.ok ? r.out : "https://registry.npmjs.org/";
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(`${url.replace(/\/$/, "")}/@playwright%2ftest`, { method: "GET", headers: { accept: "application/vnd.npm.install-v1+json" }, signal: ctrl.signal });
    clearTimeout(t);
    return { registry: /registry\.npmjs\.org/.test(url) ? "public npm" : "custom (mirror)", reachable: res.ok, status: res.status };
  } catch { return { registry: /registry\.npmjs\.org/.test(url) ? "public npm" : "custom (mirror)", reachable: false }; }
}

export async function doctor() {
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  const proxyVars = ["HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "http_proxy", "https_proxy", "npm_config_proxy", "npm_config_https_proxy"].filter((n) => process.env[n]);
  const token = process.env.MCP_LOCAL_AUTH_TOKEN;
  const cmdr = commanderPorts();
  // Each port is tried on localhost and 127.0.0.1 (localhost may resolve to IPv6 first).
  const portList = [...cmdr.ports, ...(WIN && !cmdr.ports.length ? [DEFAULT_PORT] : [])];
  const probes = [];
  if (process.env.T2P_MCP_URL) probes.push(await probeMcp(process.env.T2P_MCP_URL, token));
  for (const p of portList) {
    let r = await probeMcp(`http://localhost:${p}/mcp`, token);
    if (!r.mcp) r = await probeMcp(`http://127.0.0.1:${p}/mcp`, token);
    probes.push(r);
  }
  const found = probes.find((p) => p.mcp && p.auth === "accepted") ?? probes.find((p) => p.mcp);
  const remote = found && !/\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(found.url);
  const route = found ? (remote ? "R3 remote Commander" : "R1 same machine") : "R2 snapshot (Commander is not reachable from here)";
  const env = {
    os: `${platform()} ${release()} ${arch()}`, node: process.versions.node, nodeOk: nodeMajor >= 22, nodeAdvice: nodeMajor < 22 ? "Node 22 or 24 needed (Playwright 1.65 is tested on 22/24/26)" : null,
    npm: version("npm", ["-v"]), git: version("git"), claude: version("claude"),
    proxyVariablesSet: proxyVars, npmRegistry: await registry(), browsers: browsers(),
    tokenVariable: token ? "MCP_LOCAL_AUTH_TOKEN is set" : "MCP_LOCAL_AUTH_TOKEN is not set",
    commander: { ...cmdr, probes, mcpUrl: found?.url ?? null }, route,
  };
  const actions = [];
  if (!env.nodeOk) actions.push("Install Node.js 22 or later (24 LTS recommended) from https://nodejs.org, then open a new terminal.");
  if (!env.npmRegistry.reachable) actions.push("The npm registry is not reachable: ask for the company npm mirror URL and run `npm config set registry <url>`.");
  if (!env.browsers.downloaded.length && !env.browsers.installedChannels.length) actions.push("No browser for Playwright: install Edge or Chrome, or run `npx playwright install chromium` (set PLAYWRIGHT_DOWNLOAD_HOST to the company mirror if downloads are blocked).");
  if (WIN && !cmdr.process && !process.env.T2P_MCP_URL) actions.push("Tosca Commander is not running: start Tosca Commander, open the workspace, then reply 'done'.");
  if (found && found.auth !== "accepted") actions.push("Commander's MCP server answers but the token is missing or not accepted: in Tosca Commander open the MCP add-in settings, copy the token, set MCP_LOCAL_AUTH_TOKEN as a user environment variable (Windows: Settings > System > About > Advanced system settings > Environment Variables), restart Claude, then reply 'done'. Never paste the token into the chat.");
  if (found?.busy) actions.push("Commander is busy (a run is in progress; it answers no MCP call during a run). Wait until the run ends, then reply 'done'.");
  if (!found && !WIN) actions.push("This machine has no Tosca (route R2). On the Tosca Windows machine (Commander open, the MCP add-in on, MCP_LOCAL_AUTH_TOKEN set), with Node 22+ and a copy of this plugin's scripts folder (t2p.mjs and lib/): node scripts/t2p.mjs extract --snapshot <folder> --scope <ExecutionList or folder path>. Copy <folder> here, then continue with --snapshot <folder>. With an existing snapshot or model.json, skip the extraction.");
  env.actions = actions;
  return env;
}

export function doctorMarkdown(d) {
  const yes = (b) => (b ? "ok" : "needs action");
  const L = ["# Environment check", "", "| Item | Result |", "|---|---|",
    `| OS | ${d.os} |`, `| Node | ${d.node} (${yes(d.nodeOk)}) |`, `| npm / git | ${d.npm ?? "missing"} / ${d.git ?? "missing"} |`, `| Claude Code CLI on PATH | ${d.claude ?? "no (informational; not required by the migration tooling)"} |`,
    `| npm registry | ${d.npmRegistry.registry}, ${d.npmRegistry.reachable ? "reachable" : "not reachable"} |`, `| Proxy variables set | ${d.proxyVariablesSet.join(", ") || "none"} |`,
    `| Browsers | downloaded: ${d.browsers.downloaded.join(", ") || "none"}; installed channels: ${d.browsers.installedChannels.join(", ") || "none"} |`,
    `| Commander | ${d.commander.how}${d.commander.ports.length ? `: ports ${d.commander.ports.join(", ")}` : ""} |`,
    `| MCP | ${d.commander.mcpUrl ?? "not found"} ${d.commander.probes.filter((p) => p.mcp).map((p) => `(auth ${p.auth}${p.workspace ? `, workspace ${p.workspace}` : ""}${p.busy ? ", busy" : ""})`).join(" ")} |`,
    `| Token | ${d.tokenVariable} |`, `| Route | **${d.route}** |`, ""];
  if (d.actions.length) { L.push("## What to do", ""); d.actions.forEach((a, i) => L.push(`${i + 1}. ${a}`)); L.push(""); }
  else L.push("Nothing to do.", "");
  return L.join("\n");
}
