#!/usr/bin/env node
// Part of the casework skill. Read-only. Prints no configuration value except the guide folder name.
// Usage: node check_effective_config.mjs [--base-url https://host.example] [--project <dir>] [--override <file>]
// The server reads exactly two files: the file named by INFINITY_RULES_MCP_CONFIG_FILE (the override), then the
// user file config.json in the plugin home; a key missing in the override falls back to the user file. Blank
// values and unreadable files are skipped; file values win over the /plugin screen value. The plugin home is
// INFINITY_AUTHORING_HOME when set, else ~/.infinity-rules-mcp; only the log is read from it. The user file is always
// ~/.infinity-rules-mcp/config.json: the server takes it from the OS home, not from INFINITY_AUTHORING_HOME (4.2.0).
// A project-level .infinity-rules-mcp/config.json in the project folder (--project, default the current folder)
// is NOT read on its own: it is ACTIVE only when the override points to it. --override <file> stands in for the
// INFINITY_RULES_MCP_CONFIG_FILE of the server when this shell does not have it. Without --base-url it reports
// sources only and exits 0 unless an active file is invalid. An override that names a missing file is
// reported as override_file: missing and skipped, as the server does: the user file decides and the exit code
// is 0 (an invalid override file exits 1).
// Output keys: override_file, project_file (present state), project_file_active (new in 4.1.6: yes, no, or n/a
// when the file is absent), default_file, base_url_source (override file, default file, not in a file; the value
// "project file" was removed in 4.1.6 because it was wrong: a project file counts as "override file" when active),
// base_url, guide_folder, and the latest_* keys. An inactive project file never changes the exit code.
// Process evidence: the server logs its resolved configuration at each start, in a log shared by all sessions.
import { readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const arg = (n) => {
  const i = process.argv.indexOf(n);
  if (i < 0) return undefined;
  const v = process.argv[i + 1];
  if (v === undefined || v.startsWith("--")) { console.error(`check_effective_config: ${n} needs a value`); process.exit(2); }
  return v;
};
const wanted = arg("--base-url");
const projectDir = arg("--project") || process.cwd();
const overrideArg = arg("--override");
const blank = (v) => v === undefined || v === null || String(v).trim() === "";
// One normal form: scheme and host in lower case, default port dropped, trailing slashes dropped. A path stays and differs.
function norm(v) {
  if (typeof v !== "string") return null;
  try {
    const u = new URL(v.trim());
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) return null;
    return `${u.protocol}//${u.host}${u.pathname.replace(/\/+$/, "")}`;
  } catch { return null; }
}
const compare = (value) => { const a = norm(wanted), b = norm(value); return a === null || b === null ? "no-match" : a === b ? "match" : "no-match"; };
const out = {};

const overridePath = overrideArg || process.env.INFINITY_RULES_MCP_CONFIG_FILE;
const home = process.env.INFINITY_AUTHORING_HOME || join(homedir(), ".infinity-rules-mcp");
const defaultPath = join(homedir(), ".infinity-rules-mcp", "config.json");
function load(path) {
  if (blank(path)) return { state: "none" };
  try {
    const data = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    if (data === null || typeof data !== "object" || Array.isArray(data)) return { state: "invalid", path };
    return { state: "ok", path, data, mtime: statSync(path).mtimeMs };
  } catch (e) {
    return { state: e.code === "ENOENT" ? "missing" : "invalid", path };
  }
}
const projectPath = join(resolve(projectDir), ".infinity-rules-mcp", "config.json");
const over = load(overridePath), def = load(defaultPath);
const proj = projectPath === defaultPath ? { state: "none" } : load(projectPath);
// The project file is read only when the override names it.
const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
const projectActive = !blank(overridePath) && real(overridePath) === real(projectPath);
out.override_file = over.state;
out.project_file = proj.state;
out.project_file_active = proj.state === "none" || proj.state === "missing" ? "n/a" : projectActive ? "yes (the override points to it)" : "no (not read: INFINITY_RULES_MCP_CONFIG_FILE does not point to it)";
out.default_file = def.state;
const files = [over, def].filter((f) => f.state === "ok");
const effective = (key) => { for (const f of files) if (!blank(f.data[key])) return { value: f.data[key], file: f }; return null; };

const url = effective("pega_base_url");
out.base_url_source = url ? (url.file === over ? "override file" : "default file") : "not in a file";
out.base_url = !wanted ? "no --base-url given" : !url ? "not-in-file" : compare(url.value);

const folder = effective("pega_infinity_version");
out.guide_folder = folder ? String(folder.value).trim() : "not in a file (PEGA_INFINITY_VERSION, else the server uses 26-1)";
out.guide_overrides_in_files = ["pega_skills_path", "pega_custom_skills_paths"].filter((k) => effective(k)).join(", ") || "none";
out.guide_overrides_in_this_shell = ["PEGA_SKILLS_PATH", "PEGA_CUSTOM_SKILLS_PATHS", "INFINITY_AUTHORING_HOME", "PEGA_INFINITY_VERSION", "PEGA_BASE_URL"].filter((k) => !blank(process.env[k])).join(", ") || "none";

// Latest server start on this machine, from the log.
function latestStart() {
  let lines;
  // LF or CRLF (Windows) line ends.
  try { lines = readFileSync(join(home, "logs", "infinity-rules-mcp.log"), "utf8").split(/\r?\n/); } catch { return null; }
  let i = -1;
  for (let k = lines.length - 1; k >= 0; k--) if (lines[k].includes("Pega configuration resolved:")) { i = k; break; }
  if (i < 0) return null;
  // Log time stamps look like 2026-11-17 10:00:00.123 or 2026-11-17 10:00:00,123 (local time).
  const t = lines[i].match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:[.,](\d{1,3}))?/);
  const when = t ? Date.parse(`${t[1]}T${t[2]}.${(t[3] || "0").padEnd(3, "0")}`) : NaN;
  const block = {};
  for (const l of lines.slice(i + 1, i + 20)) {
    const m = l.match(/PegaConfigLogger -\s+([\w.-]+)\s+=\s+(.*)$/);
    if (m) block[m[1]] = m[2].trim();
  }
  return { when, block };
}
const start = latestStart();
if (!start) out.latest_server_start = "not-found";
else {
  const newest = Math.max(0, ...files.map((f) => f.mtime));
  const b = start.block;
  const unset = (v) => v === undefined || /^<.*>$/.test(v);
  const usable = !Number.isNaN(start.when);
  out.latest_server_start = !usable ? "time-unreadable" : newest && start.when < newest ? "before-last-config-edit" : "after-last-config-edit";
  // A start whose time cannot be read cannot be ordered against config edits: its values are not usable evidence.
  out.latest_start_base_url = !usable ? "not-usable" : wanted && !unset(b["base-url"]) ? compare(b["base-url"].split(/\s/)[0]) : "not-found";
  out.latest_start_guide_folder = unset(b["infinity-version"]) ? "not-found" : b["infinity-version"].split(/\s/)[0];
  out.latest_start_custom_guides = unset(b["skills.custom-paths"]) ? "none" : "set";
  out.latest_start_guides_cached = !unset(b["skills.path"]) && /dependencies/.test(b["skills.path"]) ? "yes" : "no";
}
out.process_tie = "not proven: the log is shared by all sessions; reload in this session just before this check";

for (const [k, v] of Object.entries(out)) console.log(`${k}: ${v}`);
const ok = !wanted || out.base_url === "match" || out.base_url === "not-in-file";
const stop = !ok || over.state === "invalid" || def.state === "invalid" || out.latest_start_base_url === "no-match" || out.latest_server_start === "before-last-config-edit";
process.exit(stop ? 1 : 0);
