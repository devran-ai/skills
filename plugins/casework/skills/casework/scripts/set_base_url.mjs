#!/usr/bin/env node
// Part of the casework skill. Sets pega_base_url (and optionally pega_infinity_version) in ONE config file,
// keeping every other key. Creates the folder and file when missing (project scope). For an existing file it
// keeps one backup next to it (<file>.bak, replaced on each run) and prints the backup's file name, never its
// content. Writes atomically (a temporary file in the same folder, then a rename). Mode 600 applies on macOS and
// Linux only; on Windows check the file's permissions with icacls. Prints no configuration value.
// For a file that is neither the user file nor the one INFINITY_RULES_MCP_CONFIG_FILE names (a project file), it
// also prints the settings.local.json env entry that makes the server read it. It never edits Claude settings.
// Usage: node set_base_url.mjs --file <path/to/.infinity-rules-mcp/config.json> --url <root URL> [--version 24-2|25-1|26-1]
import { chmodSync, lstatSync, realpathSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const fail = (m) => { console.error(`set_base_url: ${m}`); process.exit(1); };
const arg = (n) => {
  const i = process.argv.indexOf(n);
  if (i < 0) return undefined;
  const v = process.argv[i + 1];
  if (v === undefined || v.startsWith("--")) fail(`${n} needs a value`);
  return v;
};
let file = arg("--file");
const url = arg("--url"), version = arg("--version");
if (!file || !url) fail("needs --file and --url");
// Write through a symlink: the rename below would otherwise replace the link and leave its target on the old host.
if (existsSync(file)) file = realpathSync(file);
else if (lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) fail("--file is a link to a missing file; not changed");
let u;
try { u = new URL(url); } catch { fail("--url is not a URL"); }
if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) fail("--url must be a plain http(s) root URL");
if (/\/prweb\/?$/i.test(u.pathname)) fail("--url must be the root, without /prweb");
if (u.pathname.replace(/\/+$/, "") !== "") fail("--url must be the root URL only, without a path");
if (version !== undefined && !/^\d{2}-\d$/.test(version)) fail("--version must look like 24-2, 25-1 or 26-1");

const blank = (v) => v === undefined || v === null || String(v).trim() === "";
const posix = process.platform !== "win32";
let config = {};
let created = false;
let backup = null;
if (existsSync(file)) {
  let text;
  try { text = readFileSync(file, "utf8"); } catch { fail("existing file cannot be read; not changed"); }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  try { config = JSON.parse(text); } catch { fail("existing file is not valid JSON; not changed"); }
  if (config === null || typeof config !== "object" || Array.isArray(config)) fail("existing file is not a JSON object; not changed");
  backup = `${file}.bak`;
  // The backup is created with mode 600 from the start: no moment where it is group or world readable.
  rmSync(backup, { force: true });
  writeFileSync(backup, readFileSync(file), { mode: 0o600 });
  if (posix) chmodSync(backup, 0o600);
} else {
  mkdirSync(dirname(file), { recursive: true });
  created = true;
}
config.pega_base_url = `${u.protocol}//${u.host}`;
if (version) config.pega_infinity_version = version;
const tmp = join(dirname(file), `.${basename(file)}.${process.pid}.tmp`);
try {
  writeFileSync(tmp, JSON.stringify(config, null, 2) + "\n", { mode: 0o600 });
  if (posix) chmodSync(tmp, 0o600);
  renameSync(tmp, file);
} catch (e) {
  rmSync(tmp, { force: true });
  fail(`could not write the file (${e.code || "error"}); not changed`);
}
const keys = version ? "pega_base_url, pega_infinity_version" : "pega_base_url";
console.log(`${created ? "created" : "updated"} ${file}: ${keys}; other keys unchanged.${backup ? ` Backup: ${basename(backup)}.` : ""}${posix ? "" : " Check the file's permissions with icacls."} Reload the plugin to use it.`);
// A file in a project folder is not read on its own: the server reads only the file named by INFINITY_RULES_MCP_CONFIG_FILE and the user file.
const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
const abs = real(file);
const userFile = real(join(homedir(), ".infinity-rules-mcp", "config.json")); // the server reads this one, whatever INFINITY_AUTHORING_HOME says
const active = !blank(process.env.INFINITY_RULES_MCP_CONFIG_FILE) && real(process.env.INFINITY_RULES_MCP_CONFIG_FILE) === abs;
if (abs !== userFile && !active) {
  console.log("Note: this file takes effect only when INFINITY_RULES_MCP_CONFIG_FILE names it for the server. For one project, add this entry to <project>/.claude/settings.local.json (merge it into an existing \"env\" object; show it to the user first, this script does not edit Claude settings):");
  console.log('  {"env": {"INFINITY_RULES_MCP_CONFIG_FILE": "${CLAUDE_PROJECT_DIR}/.infinity-rules-mcp/config.json"}}');
  console.log("Then restart Claude or run /reload-plugins. pega-setup always writes to the user file, even when this override is active.");
}
