#!/usr/bin/env node
// Part of the casework skill. Read-only: finds the process listening on the OAuth callback port (default 8888)
// and says whether it may be stopped. It stops nothing.
// Verdicts:
//   free          nothing listens on the port
//   leftover      the Pega Infinity Authoring server, and no ancestor process is a running Claude process
//                 (an orphan re-parented to PID 1 or launchd counts as having none)
//   active        the Pega server, but an ancestor is a running Claude process: another session uses it
//   other         not the Pega server: do not stop it
//   unknown       the owner could not be read, or lsof / PowerShell is missing or failed (exit code 2)
// Usage: node port_owner.mjs [--port 8888]   (--port: an integer from 1 to 65535)
import { execFileSync } from "node:child_process";

const i = process.argv.indexOf("--port");
const portArg = i > 0 ? process.argv[i + 1] : "8888";
if (portArg === undefined || !/^\d{1,5}$/.test(portArg) || Number(portArg) < 1 || Number(portArg) > 65535) {
  console.error("port_owner: --port must be an integer from 1 to 65535");
  process.exit(1);
}
const port = Number(portArg);
const PEGA = /infinity-rules-mcp|infinity-authoring-plugin/i;
const CLAUDE = /(^|[\\/])claude(\.exe)?(\s|$)|[\\/]claude\.app[\\/]|Claude Helper|[\\/]Claude(\.exe)?(\s|$)|@anthropic-ai[\\/]claude-code|claude-code[\\/]cli/i;
// run() returns the output, or null when the command is missing or fails. lsof exits 1 when nothing
// listens; with no output and no error text that is a valid empty answer, not a failure.
const run = (cmd, args, emptyOk = false) => {
  try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) {
    const quiet = e.status === 1 && !String(e.stdout || "").trim() && !String(e.stderr || "").trim();
    return emptyOk && quiet ? "" : null;
  }
};
const unknown = (why) => { console.log(`port ${port}: unknown (${why})`); process.exit(2); };

function unixProc(pid) {
  const line = (run("ps", ["-o", "ppid=,command=", "-p", String(pid)]) || "").trim();
  const m = line.match(/^(\d+)\s+(.*)$/);
  return m ? { ppid: Number(m[1]), command: m[2] } : null;
}

function winProcs() {
  const out = run("powershell", ["-NoProfile", "-Command",
    "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CreationDate,CommandLine,Name | ConvertTo-Json -Compress"]);
  if (out === null) return null;
  try { return new Map(JSON.parse(out).map((p) => [p.ProcessId, p])); } catch { return null; }
}

function listener() {
  if (process.platform === "win32") {
    const raw = run("powershell", ["-NoProfile", "-Command", `(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess`]);
    if (raw === null) unknown("PowerShell is missing or failed");
    const out = raw.trim();
    if (out && !/^\d+$/.test(out)) unknown("unexpected PowerShell output");
    return out ? Number(out) : null;
  }
  const raw = run("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], true);
  if (raw === null) unknown("lsof is missing or failed");
  const out = raw.trim().split(/\s+/)[0];
  if (out && !/^\d+$/.test(out)) unknown("unexpected lsof output");
  return out ? Number(out) : null;
}

const pid = listener();
if (!pid) { console.log(`port ${port}: free`); process.exit(0); }

let command = "", ancestors = [];
if (process.platform === "win32") {
  const procs = winProcs();
  if (!procs || !procs.has(pid)) { console.log(`port ${port}: pid ${pid}, unknown`); process.exit(2); }
  let cur = procs.get(pid);
  command = cur.CommandLine || cur.Name || "";
  for (let n = 0; n < 30; n++) {
    const parent = procs.get(cur.ParentProcessId);
    // A parent created after its child is a reused PID: the real parent is gone.
    if (!parent || (parent.CreationDate && cur.CreationDate && parent.CreationDate > cur.CreationDate)) break;
    ancestors.push(parent.CommandLine || parent.Name || "");
    cur = parent;
  }
} else {
  const p = unixProc(pid);
  if (!p) { console.log(`port ${port}: pid ${pid}, unknown`); process.exit(2); }
  command = p.command;
  let ppid = p.ppid;
  for (let n = 0; n < 30 && ppid > 1; n++) {
    const q = unixProc(ppid);
    if (!q) break;
    ancestors.push(q.command);
    ppid = q.ppid;
  }
}

const name = command.split(/\s+/)[0].split(/[\\/]/).pop();
if (!PEGA.test(command)) { console.log(`port ${port}: pid ${pid} (${name}), other: not the Pega server, do not stop it`); process.exit(0); }
const claudeAncestor = ancestors.some((a) => CLAUDE.test(a));
console.log(claudeAncestor
  ? `port ${port}: pid ${pid}, active: Pega server of a running Claude session, do not stop it unless the user wants this session to take over`
  : `port ${port}: pid ${pid}, leftover: Pega server with no running Claude session above it; it can be stopped`);
