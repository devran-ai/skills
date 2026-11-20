// Checks on the generated project: type-check, test discovery, static fake-success scan,
// independent check counts, real runs and a mutation check that proves an assertion is live.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync, unlinkSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { basename, join, relative, dirname, resolve } from "node:path";
import { isBdd, expandBdd } from "./bdd.mjs";
import { layoutOf, dirs } from "./layout.mjs";

const isWin = process.platform === "win32";

// Mutation writes into the project's own files (flows, step definitions) and copies (mutant specs, features). Every
// write is journaled outside the project first, so a stopped run (Ctrl-C, a killed CI job) is undone: on SIGINT or
// SIGTERM at once, otherwise at the start of the next verify. A lock keeps two verify runs from mutating one project.
const guardDir = (target) => join(tmpdir(), `t2p-mutation-${createHash("sha1").update(resolve(target)).digest("hex").slice(0, 12)}`);
const journalPath = (target) => join(guardDir(target), "journal.json");
const readJournal = (target) => { try { return JSON.parse(readFileSync(journalPath(target), "utf8")); } catch { return []; } };
const writeJournal = (target, entries) => { mkdirSync(guardDir(target), { recursive: true }); writeFileSync(journalPath(target), JSON.stringify(entries)); };
const guarded = new Set();
function undo(target) {
  for (const e of readJournal(target).reverse()) {
    if (e.original === null) { if (existsSync(e.path)) unlinkSync(e.path); }
    else writeFileSync(e.path, e.original);
  }
  writeJournal(target, []);
}
export function guardMutation(target) {
  if (guarded.has(target)) return;
  mkdirSync(guardDir(target), { recursive: true });
  const lock = join(guardDir(target), "lock");
  if (existsSync(lock)) {
    const pid = Number(readFileSync(lock, "utf8"));
    let alive = false;
    try { process.kill(pid, 0); alive = pid !== process.pid; } catch { alive = false; }
    if (alive) throw new Error(`t2p: another verify run (process ${pid}) is mutating checks in this project; wait until it ends`);
  }
  writeFileSync(lock, String(process.pid));
  undo(target); // a run that was stopped earlier
  guarded.add(target);
  const release = () => { try { undo(target); } catch { /* best effort */ } try { unlinkSync(lock); } catch { /* gone */ } };
  process.once("exit", release);
  // SIGHUP: the terminal or the parent shell went away (a closed window, a stopped background job).
  const codes = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 };
  for (const sig of Object.keys(codes)) process.once(sig, () => { release(); process.exit(codes[sig]); });
}
// Writes content to path for the duration of fn, journaled, and restores the file (or removes a new one) afterwards.
function withFile(target, path, content, fn) {
  const original = existsSync(path) ? readFileSync(path, "utf8") : null;
  writeJournal(target, [...readJournal(target), { path, original }]);
  if (content !== undefined) writeFileSync(path, content); // undefined: a file the run itself creates
  try { return fn(); } finally {
    if (original === null) { if (existsSync(path)) unlinkSync(path); } else writeFileSync(path, original);
    writeJournal(target, readJournal(target).filter((e) => e.path !== path));
  }
}
// The reachability probe: replaces a check by a statement that always fails, valid after "await" or on its own.
const PROBE = "(() => { throw new Error('t2p: reachability probe'); })()";
// The stack frames of a failure that lie in the project's own files (not node_modules), as relative paths and lines.
// Real path when the file exists: stack frames name real paths, while the target can be given through a symlink (the
// macOS temp folder /var -> /private/var) or a Windows short name. Paths that do not exist are only resolved.
const realOr = (p) => { try { return realpathSync.native(p); } catch { return p; } };
function framesOf(target, stack) {
  const out = [];
  const root = realOr(resolve(target));
  // One frame per stack line: "at fn (<path>:<line>:<col>)" or "at <path>:<line>:<col>"; paths may contain spaces.
  for (const m of String(stack ?? "").split("\n").map((l) => /\((.+\.(?:ts|js|mjs|feature)):(\d+):\d+\)\s*$/.exec(l) ?? /^\s*at (?:async )?(.+\.(?:ts|js|mjs|feature)):(\d+):\d+\s*$/.exec(l)).filter(Boolean)) {
    const abs = realOr(resolve(m[1]));
    const rel = relative(root, abs).replace(/\\/g, "/");
    if (rel.startsWith("..") || /(^|\/)node_modules\//.test(rel)) continue;
    out.push({ file: rel, line: Number(m[2]) });
  }
  return out.slice(0, 20);
}
// A mutant is killed only by a failure AT the mutated statement (H4): its stack names the mutated lines, or the error
// carries the mutated value. A failure elsewhere (a sleeping environment, a sign-in, a timeout in another step) is
// inconclusive, never a kill.
const MUTANT_MARK = /__t2p_mutant__|987654/;
const lineOf = (text, offset) => text.slice(0, offset).split("\n").length;
export function classifyMutant(results, at) {
  if (!results.length) return "inconclusive";
  if (results.some((r) => r.status === "passed")) return "survived";
  const here = (r) => MUTANT_MARK.test(r.error ?? "") || (r.frames ?? []).some((f) => f.file === at.file && f.line >= at.from && f.line <= at.to);
  return results.every((r) => (r.status === "failed" || r.status === "timedOut") && here(r)) ? "killed" : "elsewhere";
}
// Runs a mutant; a failure elsewhere is run once more before it counts as inconclusive.
function judgeMutant(runOnce, at) {
  let res = runOnce();
  let verdict = classifyMutant(res, at);
  if (verdict === "elsewhere") { res = runOnce(); verdict = classifyMutant(res, at); }
  return { verdict: verdict === "elsewhere" ? "inconclusive" : verdict, statuses: res.map((r) => r.status), error: res.find((r) => r.status !== "passed")?.error ?? null };
}

// The code a test's proof stands on (H3): its own file plus every shared file t2p generated (flows, screens, data,
// step definitions, the Pega layer, the config), read from disk, so a hand fix, a plan change or a plugin upgrade that
// changes the code resets L3-L5 for the tests it touches. Specs and features of other tests do not count.
export function codeHash(target, t, ledger) {
  const h = createHash("sha256");
  const own = new Set([t.file, t.feature].filter(Boolean));
  const shared = Object.keys(ledger?.files ?? {}).filter((f) => !/\.(spec\.ts|feature)$/.test(f) && !/^migration\//.test(f) && /\.(ts|js|mjs|json)$/.test(f)).sort();
  for (const f of [...own, ...shared]) { const p = join(target, f); if (existsSync(p)) h.update(f).update("\0").update(readFileSync(p)); }
  return h.digest("hex").slice(0, 16);
}
// A gate counts only while the code it ran against is unchanged.
const current = (gate, t) => !!gate && !!t.codeHash && gate.codeHash === t.codeHash;

// Offsets of t2p.condition(...) callbacks: a throw inside one is caught by the runtime (a Tosca If condition).
function conditionRanges(text) {
  const out = [];
  for (let i = 0; (i = text.indexOf("t2p.condition(", i)) >= 0; ) { const b = text.indexOf("{", i); const e = blockEnd(text, b); out.push([i, e]); i = e + 1; }
  return out;
}

// Tools run through node with their JS entry point, never through a shell: on Windows a shell would split
// arguments such as "--grep Apply for a loan" at the spaces (field: Windows VM, 2026-11-12).
const ENTRY = { playwright: ["@playwright", "test", "cli.js"], tsc: ["typescript", "bin", "tsc"], bddgen: ["playwright-bdd", "dist", "cli", "index.js"], eslint: ["eslint", "bin", "eslint.js"] };
function bin(target, name, override) {
  if (override) return override;
  const js = join(target, "node_modules", ...ENTRY[name]);
  if (existsSync(js)) return js;
  const p = join(target, "node_modules", ".bin", isWin ? `${name}.cmd` : name);
  return existsSync(p) ? p : null;
}

function run(cmd, args, cwd, env = {}) {
  const viaNode = /\.(c|m)?js$/i.test(cmd) || /[\\/]bin[\\/]tsc$/.test(cmd);
  const r = viaNode
    ? spawnSync(process.execPath, [cmd, ...args], { cwd, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024 })
    : spawnSync(cmd, args, { cwd, encoding: "utf8", env: { ...process.env, ...env }, shell: false, maxBuffer: 64 * 1024 * 1024 });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || "") + (r.error ? String(r.error.message) : "") };
}

function walk(dir, re, out = []) {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (f === "node_modules" || f.startsWith(".")) continue;
    if (statSync(p).isDirectory()) walk(p, re, out); else if (re.test(f)) out.push(p);
  }
  return out;
}

// Blueprint B: bddgen writes the feature tests before Playwright lists or runs them. Missing steps fail here.
export function bddgen(target) {
  if (!isBdd(target)) return { ok: true, skipped: true };
  const g = bin(target, "bddgen");
  if (!g) return { ok: false, out: "playwright-bdd is not installed in the target (run npm ci there)" };
  const r = run(g, [], target);
  return { ok: r.code === 0, out: r.out.trim().split("\n").slice(-30).join("\n") };
}

// Index of the matching closing brace for the "{" at `start`, ignoring strings and comments.
function blockEnd(src, start) {
  let depth = 0, i = start, inStr = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (c === "\\") { i++; continue; } if (c === inStr) inStr = null; continue; }
    if (c === "/" && src[i + 1] === "/") { i = src.indexOf("\n", i); if (i < 0) return src.length; continue; }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{") depth++;
    if (c === "}" && --depth === 0) return i;
  }
  return src.length;
}

// Checks inside t2p.condition(...) only choose a branch (Tosca conditions never fail a test), so they are not counted.
function stripConditions(s) {
  let out = "", i = 0;
  for (;;) {
    const j = s.indexOf("t2p.condition(", i);
    if (j < 0) return out + s.slice(i);
    const b = s.indexOf("{", j);
    const e = blockEnd(s, b);
    out += s.slice(i, j);
    i = e + 1;
  }
}
const countExpects = (s) => (stripConditions(s).match(/\bexpect(\.poll)?\(/g) || []).length;

function blockCounts(target) {
  const counts = {}, calls = {};
  for (const f of [...walk(join(target, "blocks"), /\.ts$/), ...walk(dirs(target).flows, /\.ts$/)]) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/export async function (\w+)\([^)]*\)[^{]*\{/g)) {
      const end = blockEnd(src, m.index + m[0].length - 1);
      const body = src.slice(m.index + m[0].length, end);
      counts[m[1]] = countExpects(body);
      calls[m[1]] = [...body.matchAll(/await (\w+)\(page, t2p/g)].map((x) => x[1]);
    }
  }
  const total = (fn, seen = new Set()) => (seen.has(fn) ? 0 : (seen.add(fn), (counts[fn] ?? 0) + (calls[fn] || []).reduce((a, c) => a + total(c, seen), 0)));
  return Object.fromEntries(Object.keys(counts).map((k) => [k, total(k)]));
}

// Independent re-count of checks per ledger test, from the source files on disk.
export function recount(target, ledgerTests) {
  const blocks = blockCounts(target);
  const cache = {};
  const out = {};
  const bdd = ledgerTests.some((t) => t.bdd) ? expandBdd(target) : [];
  for (const t of ledgerTests) {
    if (!t.file || !existsSync(join(target, t.file))) continue;
    if (t.bdd) {
      // Blueprint B: the checks the scenario really runs: Then steps, checks in its business flows, and blocks.
      const x = bdd.find((e) => e.name === t.name);
      if (!x || x.missing.length) { out[t.key] = null; continue; }
      let n = countExpects(x.text);
      for (const c of x.text.matchAll(/await (\w+)\(page, t2p/g)) n += blocks[c[1]] ?? 0;
      out[t.key] = n;
      continue;
    }
    const src = (cache[t.file] ??= readFileSync(join(target, t.file), "utf8"));
    let body = null;
    const rowsLoop = t.rowsVar ? new RegExp(`for \\(const row of ${t.rowsVar}\\) \\{[\\s\\S]*?test\\(row\\.name,[\\s\\S]*?async \\(\\{[^}]*\\}\\) => \\{`) : /^const rows = [\s\S]*?test\(row\.name,[\s\S]*?async \(\{[^}]*\}\) => \{/m;
    if (t.rowsVar || /^const rows = /m.test(src)) {
      const m = rowsLoop.exec(src);
      if (m) body = src.slice(m.index + m[0].length, blockEnd(src, m.index + m[0].length - 1));
    } else {
      const head = `test(${JSON.stringify(t.name)},`;
      const i = src.indexOf(head);
      if (i >= 0) { const b = src.indexOf("=> {", i) + 3; body = src.slice(b + 1, blockEnd(src, b)); }
    }
    if (body == null) { out[t.key] = null; continue; }
    let n = countExpects(body);
    for (const c of body.matchAll(/await (\w+)\(page, t2p/g)) n += blocks[c[1]] ?? 0;
    out[t.key] = n;
  }
  return out;
}

export function staticScan(target) {
  const findings = [];
  for (const f of [...walk(dirs(target).tests, /\.spec\.ts$/), ...walk(join(target, "blocks"), /\.ts$/), ...walk(dirs(target).flows, /\.ts$/), ...walk(dirs(target).steps, /\.ts$/)]) {
    const src = readFileSync(f, "utf8");
    const rel = relative(target, f).replace(/\\/g, "/");
    const rules = [
      [/\btest\.(skip|fixme|fail)\s*\(/g, "skip/fixme/fail: the test would not count as migrated"],
      [/\.only\s*\(/g, "focused test (.only)"],
      [/waitForTimeout\s*\(/g, "fixed wait"],
      [/\bif\s*\([^)]*\)\s*\{?[^\n}]*\bexpect\(/g, "conditional expect"],
      [/catch\s*\([^)]*\)\s*\{\s*\}/g, "swallowed error"],
      [/expect\(true\)|expect\(1\)\.toBe\(1\)/g, "assertion that cannot fail"],
    ];
    for (const [re, msg] of rules) for (const m of src.matchAll(re)) findings.push({ file: rel, line: src.slice(0, m.index).split("\n").length, issue: msg });
  }
  return findings;
}

export function typecheck(target, opts = {}) {
  const tsc = bin(target, "tsc", opts.tsc);
  if (!tsc) return { ok: null, out: "TypeScript not installed in the target (run npm ci there)" };
  const r = run(tsc, ["--noEmit", "-p", layoutOf(target).tsconfig], target);
  return { ok: r.code === 0, out: r.out.trim().split("\n").slice(0, 60).join("\n") };
}

// L1 lint: the project's ESLint over the migrated code, when the project has an ESLint config (release review H3).
export function lint(target) {
  const cfg = ["eslint.config.mjs", "eslint.config.js", "eslint.config.cjs", "eslint.config.ts"].find((f) => existsSync(join(target, f)));
  if (!cfg) return { ok: null, out: "no ESLint config in the project: lint not part of L1" };
  const e = bin(target, "eslint");
  if (!e) return { ok: null, out: "ESLint is not installed in the target (run npm ci there)" };
  const l = layoutOf(target);
  const paths = l.existing ? [l.srcRoot, l.testsRoot].filter((p) => existsSync(join(target, p))) : ["."];
  const r = run(e, paths, target);
  return { ok: r.code === 0, out: r.out.trim().split("\n").slice(-40).join("\n") };
}
export function listTests(target, opts = {}) {
  const pw = bin(target, "playwright", opts.playwright);
  if (!pw) return { ok: null, count: 0, out: "Playwright not installed in the target (run npm ci there)" };
  // --reporter=list so discovery never writes or replaces an HTML report.
  const g = bddgen(target);
  if (!g.ok) return { ok: false, count: 0, out: g.out };
  // In an existing project only the migration's own projects are listed and run.
  const own = (l) => (l.existing && l.projects?.length ? l.projects.map((p) => `--project=${p}`) : []);
  const r = run(pw, ["test", "--list", "--reporter=list", ...(opts.project ? [`--project=${opts.project}`] : own(layoutOf(target)))], target);
  const m = /Total: (\d+) tests? in (\d+) files?/.exec(r.out);
  return { ok: r.code === 0, count: m ? Number(m[1]) : 0, out: r.out.trim().split("\n").slice(-40).join("\n") };
}

export function runTests(target, opts = {}) {
  const pw = bin(target, "playwright", opts.playwright);
  if (!pw) return { ok: null, results: {}, out: "Playwright not installed in the target" };
  // Each verify phase writes to its own folder under migration/runs (M4): the project's own test-results/ is never
  // cleaned by verify, and one phase never wipes the traces of another.
  const outDir = join(target, "migration", "runs", opts.phase ?? "run");
  mkdirSync(outDir, { recursive: true });
  const json = join(outDir, "t2p-run.json");
  if (!opts.noGen) { const g = bddgen(target); if (!g.ok) return { ok: false, results: {}, out: g.out }; }
  const args = ["test", "--reporter=list,json", `--output=${outDir}`, ...(opts.grep ? [`--grep=${opts.grep}`] : []), ...(opts.project ? [`--project=${opts.project}`] : (() => { const l = layoutOf(target); return l.existing && l.projects?.length ? l.projects.map((p) => `--project=${p}`) : []; })()), ...(layoutOf(target).workersFlag ? ["--workers=1"] : []), ...(opts.repeat ? ["--repeat-each", String(opts.repeat)] : []), ...(opts.files || [])];
  if (existsSync(json)) unlinkSync(json); // never read the results of an earlier run
  const r = run(pw, args, target, { PLAYWRIGHT_JSON_OUTPUT_NAME: json, ...(opts.phase === "mutants" ? { T2P_MUTANT: "1" } : {}), ...(opts.env || {}) });
  const results = {};
  if (existsSync(json)) {
    const data = JSON.parse(readFileSync(json, "utf8"));
    const visit = (suite) => {
      for (const s of suite.suites || []) visit(s);
      for (const spec of suite.specs || []) for (const t of spec.tests || []) {
        const key = (t.annotations || []).find((a) => a.type === "tosca-id")?.description ?? spec.title;
        const status = t.results?.at(-1)?.status ?? t.status;
        const msg = t.results?.at(-1)?.error?.message?.replace(/\x1b\[[0-9;]*m/g, "") ?? null;
        const err = msg ? msg.split("\n").filter((l) => /\S/.test(l)).filter((l, i) => i === 0 || /^(Expected|Received|Locator)/.test(l.trim())).map((l) => l.trim()).join(" | ") : null;
        const stack = t.results?.at(-1)?.error?.stack ?? "";
        const where = new RegExp(`${escapeRe(basename(String(spec.file ?? suite.file ?? "x")))}:(\\d+):`).exec(stack);
        // Blueprint B: a failure inside a business flow names the flow file and line (its Tosca step comment).
        const inFlow = /((?:src[\\/]flows)[\\/][^\s:()]+\.ts):(\d+):\d+/.exec(stack);
        (results[key] ||= []).push({ project: t.projectName, status, error: err, file: spec.file ?? suite.file ?? null, failedLine: where ? Number(where[1]) : null, ...(inFlow ? { flowFile: inFlow[1].replace(/\\/g, "/"), flowLine: Number(inFlow[2]) } : {}), frames: framesOf(target, stack) });
      }
    };
    for (const s of data.suites || []) visit(s);
  }
  return { ok: r.code === 0, results, out: r.out.trim().split("\n").slice(-30).join("\n") };
}

// Mutation check: copy the spec, break the first exact expectation, run only that copy; it must fail.
export function mutationCheck(target, ledgerTest, opts = {}) {
  const src = readFileSync(join(target, ledgerTest.file), "utf8");
  const re = /exactPattern\(("(?:[^"\\]|\\.)*"|row\.\w+|t2p\.v\([^)]*\))\)/;
  const m = re.exec(src);
  if (!m) return { ok: null, note: "no exact expectation to mutate in this file" };
  const mutated = src.replace(re, `exactPattern(${m[1]} + "__t2p_mutant__")`);
  const mutantRel = ledgerTest.file.replace(/\.spec\.ts$/, ".t2p-mutant.spec.ts");
  guardMutation(target);
  return withFile(target, join(target, mutantRel), mutated, () => {
    // File filters are regular expressions over the path; the escaped file name works with / and \\ separators.
    const mutantName = basename(mutantRel);
    const r = runTests(target, { ...opts, phase: "mutants", files: [escapeRe(mutantName)], grep: opts.grep ?? escapeRe(ledgerTest.name) });
    const statuses = Object.values(r.results).flat().filter((x) => !x.file || basename(String(x.file)) === mutantName).map((x) => x.status);
    return { ok: statuses.length > 0 && statuses.every((s) => s === "failed" || s === "timedOut"), statuses, note: "the mutated assertion must make the test fail" };
  });
}

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Environment variables the generated project needs (names only): Tosca password step values and password TCPs
// read by the runtime, and the persona accounts of the chosen environment file. Values are never read here.
export function requiredVariables(target, envName) {
  const need = new Set();
  const stepSecretsWithUser = new Set();
  // Password TCPs of the Tosca configurations (names only).
  const secretTcps = [];
  for (const cfg of [join(dirs(target).support, "configurations.ts"), join(target, "t2p", "configurations.ts")]) {
    if (!existsSync(cfg)) continue;
    for (const m of readFileSync(cfg, "utf8").matchAll(/"([^"]+)": \{\s*"value": "[^"]*",\s*"type": "(Password|Secret)"/gi)) secretTcps.push(m[1]);
  }
  // Flows by function name, so a spec counts what the flows it calls read.
  const flows = {};
  for (const f of [...walk(dirs(target).flows, /\.ts$/), ...walk(join(target, "blocks"), /\.ts$/)]) for (const m of readFileSync(f, "utf8").matchAll(/export async function (\w+)/g)) flows[m[1]] = readFileSync(f, "utf8");
  const reach = (text, seen = new Set()) => { let out = text; for (const m of text.matchAll(/await (\w+)\(page, t2p/g)) if (flows[m[1]] && !seen.has(m[1])) { seen.add(m[1]); out += reach(flows[m[1]], seen); } return out; };
  const sources = [...walk(dirs(target).tests, /\.spec\.ts$/).map((f) => readFileSync(f, "utf8")), ...(isBdd(target) ? expandBdd(target).map((x) => x.text) : [])];
  for (const src of sources) {
    const text = reach(src);
    // A test that expects a rejection (@t2p-negative) never uses the account password: its step variable is needed.
    const negative = /@t2p-negative/.test(src);
    for (const m of text.matchAll(/t2p\.secret\("([^"]+)"(\)|, \{ user: )/g)) {
      // With a user name, a persona account with that user serves too (t2p.secret falls back to it): its variables are named below.
      if (m[2] === ")" || negative) need.add(`T2P_SECRET_STEP_${m[1].replace(/[^A-Za-z0-9]/g, "_").toUpperCase()}`);
      else stepSecretsWithUser.add(`T2P_SECRET_STEP_${m[1].replace(/[^A-Za-z0-9]/g, "_").toUpperCase()}`);
    }
    // Buffer values set in this spec resolve dynamic names such as {CP[PEGA_Password_{B[PEGA_Persona]}]}.
    const buffers = {};
    for (const m of text.matchAll(/t2p\.setBuffer\("([^"]+)", "([^"]*)"\)/g)) (buffers[m[1]] ||= new Set()).add(m[2]);
    for (const ref of [...text.matchAll(/\{CP\[((?:[^\[\]]|\[[^\]]*\])+)\]\}/gi)].map((m) => m[1])) {
      const names = /\{B\[/i.test(ref) ? (() => { const b = /\{B\[([^\]]+)\]\}/i.exec(ref); const vals = buffers[b[1]] ? [...buffers[b[1]]] : null; return vals ? vals.map((v) => ref.replace(b[0], v)) : [new RegExp(`^${ref.split(/\{B\[[^\]]+\]\}/i).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}$`, "i")]; })() : [ref];
      for (const n of names) for (const t of secretTcps) if (n instanceof RegExp ? n.test(t) : n.toLowerCase() === t.toLowerCase()) need.add(`T2P_SECRET_${t.replace(/[^A-Za-z0-9]/g, "_").toUpperCase()}`);
    }
  }
  // Persona accounts of the environment that the specs actually sign in as.
  const envFile = join(dirs(target).config, "environments", `${envName ?? "test"}.json`);
  if (existsSync(envFile)) {
    const used = new Set(sources.flatMap((src) => [...src.matchAll(/(?:signIn|as)\("([^"]+)"\)/g)].map((m) => m[1].replace(/[^A-Za-z0-9]/g, ""))));
    try { for (const [k, pool] of Object.entries(JSON.parse(readFileSync(envFile, "utf8")).personas ?? {})) if (used.has(k)) for (const a of Array.isArray(pool) ? pool : [pool]) { if (a.userVariable) need.add(a.userVariable); if (a.passwordVariable) need.add(a.passwordVariable); } } catch { /* reported by the run */ }
  }
  // A step password typed next to a user name: every persona account of the environment (one of them has that user),
  // or the step variable when the environment has no persona accounts.
  if (stepSecretsWithUser.size) {
    let accounts = [];
    // Only the personas the specs sign in as, when they name any; otherwise every persona of the environment.
    const usedPersonas = new Set(sources.flatMap((src) => [...src.matchAll(/(?:signIn|as)\("([^"]+)"\)/g)].map((m) => m[1].replace(/[^A-Za-z0-9]/g, ""))));
    try { accounts = existsSync(envFile) ? Object.entries(JSON.parse(readFileSync(envFile, "utf8")).personas ?? {}).filter(([k]) => !usedPersonas.size || usedPersonas.has(k)).flatMap(([, p]) => (Array.isArray(p) ? p : [p])) : []; } catch { accounts = []; }
    if (accounts.length) for (const a2 of accounts) { if (a2.userVariable) need.add(a2.userVariable); if (a2.passwordVariable) need.add(a2.passwordVariable); }
    else for (const n of stepSecretsWithUser) need.add(n);
  }
  return [...need].sort();
}

// A failure caused by missing configuration or secrets is "blocked", not a migration defect.
export const BLOCKED = /needs environment variable|is not configured: set|set environment variable|configuration parameter "[^"]+" is not defined|set T2P_API_BASE_URL|Configuration file missing|has \d+ account\(s\) but worker \d+|CI shards need at least/;

// The Tosca step a failing line belongs to: the nearest "// <step>" comment or test.step title above it.
export function stepAtLine(target, relFile, line) {
  const p = join(dirs(target).tests, relFile);
  const file = existsSync(p) ? p : join(target, relFile);
  if (!line || !existsSync(file)) return null;
  const lines = readFileSync(file, "utf8").split("\n").slice(0, line);
  for (let i = lines.length - 1; i >= 0; i--) {
    const c = /^\s*\/\/ (.+?)\s*$/.exec(lines[i]);
    if (c && !/^Tosca |^disabled in Tosca|^\w+: /.test(c[1])) return c[1];
    const st = /test\.step\("([^"]+)"/.exec(lines[i]);
    if (st) return st[1];
  }
  return null;
}

// Body of one test (or of the row loop's test) as [start, end) offsets in its spec source.
export function testBodyRange(src, t) {
  if (t.rowsVar || /^const rows = /m.test(src)) {
    const re = t.rowsVar ? new RegExp(`for \\(const row of ${t.rowsVar}\\) \\{[\\s\\S]*?test\\(row\\.name,[\\s\\S]*?async \\(\\{[^}]*\\}\\) => \\{`) : /^const rows = [\s\S]*?test\(row\.name,[\s\S]*?async \(\{[^}]*\}\) => \{/m;
    const m = re.exec(src);
    return m ? [m.index + m[0].length, blockEnd(src, m.index + m[0].length - 1)] : null;
  }
  const i = src.indexOf(`test(${JSON.stringify(t.name)},`);
  if (i < 0) return null;
  const b = src.indexOf("=> {", i) + 3;
  return [b + 1, blockEnd(src, b)];
}

// End offset of the subject inside "expect(<subject>)" (0 when not found).
function subjectEnd(stmt) {
  const open = stmt.indexOf("(");
  let depth = 0;
  for (let i = open; i < stmt.length; i++) { if (stmt[i] === "(") depth++; else if (stmt[i] === ")" && --depth === 0) return i; }
  return 0;
}

// Check sites inside a test body: each expect statement outside t2p.condition, with the mutation that must kill it.
export function checkSites(body) {
  const skip = [];
  for (let i = 0; (i = body.indexOf("t2p.condition(", i)) >= 0; ) { const b = body.indexOf("{", i); const e = blockEnd(body, b); skip.push([i, e]); i = e + 1; }
  const sites = [];
  for (const m of body.matchAll(/\bexpect(\.poll)?\(/g)) {
    if (skip.some(([a, b]) => m.index >= a && m.index <= b)) continue;
    let depth = 0, j = m.index;
    for (; j < body.length; j++) { const c = body[j]; if (c === "(" || c === "{" || c === "[") depth++; else if (c === ")" || c === "}" || c === "]") depth--; else if (c === ";" && depth === 0) break; }
    const stmt = body.slice(m.index, j);
    let mutated = null, how = null;
    if (/\)\.not\./.test(stmt)) { mutated = stmt.replace(/\)\.not\./, ")."); how = "negation removed"; }
    else if (/exactPattern\(/.test(stmt)) { mutated = stmt.replace(/exactPattern\(([\s\S]*)\)(\s*(,|\)))/, (x, a, rest) => `exactPattern(${a} + "__t2p_mutant__")${rest}`); how = "expected value changed"; }
    // Visibility checks are waits (Tosca WaitOn): inverting them races the page (an element not rendered yet is
    // "hidden"). The mutant instead points the check at an element that never appears / is always shown.
    else if (/\.toBeVisible\(/.test(stmt) && subjectEnd(stmt) > 0) { const e = subjectEnd(stmt); mutated = `${stmt.slice(0, e)}.filter({ hasText: /__t2p_mutant__/ })${stmt.slice(e)}`; how = "target replaced by an element that never appears"; }
    else if (/\.toBeHidden\(/.test(stmt) && subjectEnd(stmt) > 0) { const e = subjectEnd(stmt); const open = stmt.indexOf("(") + 1; mutated = `${stmt.slice(0, open)}(${stmt.slice(open, e)}).page().locator('html')${stmt.slice(e)}`; how = "target replaced by the always-visible page root"; }
    // A count the element never has: a wait for an element to go (0) or come (1) passes at once on 1 or 0, which is no proof.
    else if (/\.toHaveCount\(0/.test(stmt)) { mutated = stmt.replace(".toHaveCount(0", ".toHaveCount(987654"); how = "count 0 -> 987654 (never reached)"; }
    else if (/\.toHaveCount\(1/.test(stmt)) { mutated = stmt.replace(".toHaveCount(1", ".toHaveCount(987654"); how = "count 1 -> 987654 (never reached)"; }
    else if (/new RegExp\(/.test(stmt)) { mutated = stmt.replace("new RegExp(", 'new RegExp("__t2p_mutant__" + '); how = "pattern changed"; }
    else if (/\.toBe\(true\)/.test(stmt)) { mutated = stmt.replace(".toBe(true)", ".toBe(false)"); how = "true -> false"; }
    else if (/\.toBeEnabled\(/.test(stmt)) { mutated = stmt.replace(".toBeEnabled(", ".toBeDisabled("); how = "enabled -> disabled"; }
    else if (/\.toBeDisabled\(/.test(stmt)) { mutated = stmt.replace(".toBeDisabled(", ".toBeEnabled("); how = "disabled -> enabled"; }
    else if (/\.toBeChecked\(/.test(stmt)) { mutated = stmt.replace(").toBeChecked(", ").not.toBeChecked("); how = "checked -> not checked"; }
    else { const cmp = { toBeGreaterThan: "toBeLessThanOrEqual", toBeLessThan: "toBeGreaterThanOrEqual", toBeGreaterThanOrEqual: "toBeLessThan", toBeLessThanOrEqual: "toBeGreaterThan" }; const k = Object.keys(cmp).find((x) => stmt.includes(`.${x}(`)); if (k) { mutated = stmt.replace(`.${k}(`, `.${cmp[k]}(`); how = "comparison inverted"; } }
    sites.push({ start: m.index, end: j, statement: stmt, mutated, how });
  }
  return sites;
}

// L3: mutate checks one at a time; each mutant must make the test fail. budget: "all" or "risk" (all checks of
// level-debt tests, else the last check). Returns per-test counts; survivors are listed with their statement.
export function mutateChecks(target, t, opts = {}) {
  if (t.bdd) return mutateBdd(target, t, opts);
  const file = join(target, t.file);
  const src = readFileSync(file, "utf8");
  const range = testBodyRange(src, t);
  if (!range) return { total: 0, mutated: 0, killed: 0, survived: [], notMutable: [], note: "test body not found" };
  const body = src.slice(range[0], range[1]);
  // The test's own checks, and the checks of the flows (reused blocks) it calls, in the order they run. A flow check
  // is mutated in place in its flow file and restored afterwards; only this test runs against it.
  const sites = [];
  guardMutation(target);
  const flowFns = flowIndex(target);
  const walkCalls = (text, offsetOf, seen) => {
    const own = checkSites(text).map((c) => ({ ...c, pos: offsetOf(c.start) }));
    const inCondition = conditionRanges(text);
    const calls = [...text.matchAll(/await (\w+)\(page, t2p/g)].filter((m) => flowFns[m[1]] && !seen.has(m[1]) && !inCondition.some(([a, b]) => m.index >= a && m.index <= b)).map((m) => ({ fn: m[1], pos: offsetOf(m.index) }));
    const out = [...own.map((c) => ({ ...c, kind: "spec-or-flow" }))];
    for (const c of calls) {
      const fl = flowFns[c.fn];
      const nested = walkCalls(fl.body, () => c.pos, new Set([...seen, c.fn])).map((x) => ({ ...x, flow: x.flow ?? fl }));
      out.push(...nested);
    }
    return out;
  };
  for (const x of walkCalls(body, (i) => i, new Set())) sites.push(x);
  sites.sort((a, b) => a.pos - b.pos);
  const mutable = sites.filter((x) => x.mutated);
  const chosen = opts.budget === "all" || t.levelDebt ? mutable : mutable.slice(-1);
  const mutantRel = t.file.replace(/\.spec\.ts$/, ".t2p-mutant.spec.ts");
  const out = { budget: opts.budget === "all" || t.levelDebt ? "full" : "risk", total: sites.length, mutated: 0, killed: 0, survived: [], notMutable: sites.filter((x) => !x.mutated).map((x) => x.statement.slice(0, 120)) };
  const ownResults = (r, file) => Object.values(r.results).flat().filter((x) => !x.file || basename(String(x.file)) === basename(file));
  const grep = `${escapeRe(t.name)}(?= @|$)`; // grep also sees the tags
  const span = (text, offset, mutated) => { const from = lineOf(text, offset); return { from, to: from + (mutated.match(/\n/g)?.length ?? 0) }; };
  for (const site of chosen) {
    let judged;
    if (site.flow) {
      // In place in the flow file (journaled), restored right after the run.
      const fsrc = site.flow.src;
      const content = fsrc.slice(0, site.flow.start + site.start) + site.mutated + fsrc.slice(site.flow.start + site.end);
      const at = { file: relative(target, site.flow.path).replace(/\\/g, "/"), ...span(content, site.flow.start + site.start, site.mutated) };
      judged = judgeMutant(() => withFile(target, site.flow.path, content, () => ownResults(runTests(target, { ...opts, phase: "mutants", files: [escapeRe(basename(t.file))], grep }), t.file)), at);
    } else {
      const mutantBody = body.slice(0, site.start) + site.mutated + body.slice(site.end);
      const content = src.slice(0, range[0]) + mutantBody + src.slice(range[1]);
      const at = { file: mutantRel.replace(/\\/g, "/"), ...span(content, range[0] + site.start, site.mutated) };
      judged = judgeMutant(() => withFile(target, join(target, mutantRel), content, () => ownResults(runTests(target, { ...opts, phase: "mutants", files: [escapeRe(basename(mutantRel))], grep }), mutantRel)), at);
    }
    // A surviving check inside a flow may not run in this test at all (a Tosca If branch it does not take): the
    // statement is replaced by a forced error; if the test still passes, the check is "not reached", not weak.
    if (judged.verdict === "survived" && site.flow) {
      const fsrc = site.flow.src;
      const probe = withFile(target, site.flow.path, fsrc.slice(0, site.flow.start + site.start) + PROBE + fsrc.slice(site.flow.start + site.end), () => ownResults(runTests(target, { ...opts, phase: "mutants", files: [escapeRe(basename(t.file))], grep }), t.file).map((x) => x.status));
      if (probe.length && probe.every((x) => x === "passed")) { (out.notReached ||= []).push({ statement: site.statement.slice(0, 160), flow: relative(target, site.flow.path).replace(/\\/g, "/"), why: "not run by this test (for example a Tosca If branch it does not take)" }); continue; }
    }
    if (judged.verdict === "inconclusive") { (out.inconclusive ||= []).push({ statement: site.statement.slice(0, 160), how: site.how, statuses: judged.statuses, error: judged.error ? String(judged.error).slice(0, 200) : null }); continue; }
    out.mutated++;
    if (judged.verdict === "killed") out.killed++;
    else out.survived.push({ statement: site.statement.slice(0, 160), how: site.how, statuses: judged.statuses });
  }
  return out;
}

// Flow functions of a layered project (src/flows, blocks/): name -> file, its source and the body of the function.
function flowIndex(target) {
  const out = {};
  for (const path of [...walk(dirs(target).flows, /\.ts$/), ...walk(join(target, "blocks"), /\.ts$/)]) {
    const src = readFileSync(path, "utf8");
    for (const m of src.matchAll(/^export async function (\w+)\([^)]*\)[^{]*\{$/gm)) {
      const start = m.index + m[0].length;
      const end = src.indexOf("\n}", start);
      if (end > start && !out[m[1]]) out[m[1]] = { path, src, start, body: src.slice(start, end) };
    }
  }
  return out;
}

// Proof levels per ledger test (plan 6.1 section 17.3). Never rounds up.
// Blueprint B (L3): every check of the scenario, in step order. A Then step with a value is mutated in a copy of the
// feature (the value becomes one that never appears); other checks are mutated in place in their step definition or
// business flow and restored afterwards. The test runs alone each time and must fail.
function bddSites(target, x) {
  const sites = [];
  for (const st of x.steps) {
    if (!st.def) continue;
    if (st.flow) {
      const src = readFileSync(join(target, st.flow.file), "utf8");
      const lines = src.split("\n");
      const head = lines.slice(0, st.flow.start).join("\n").length + 1;
      const body = lines.slice(st.flow.start, st.flow.end - 1).join("\n");
      for (const c of checkSites(body)) sites.push({ kind: "inplace", file: st.flow.file, src, start: head + c.start, end: head + c.end, mutated: c.mutated, statement: c.statement, how: c.how });
      // The checks of reused blocks the business flow calls, in place in their flow files (as in Blueprint A).
      const index = flowIndex(target);
      const nested = (text, seen) => { const inCondition = conditionRanges(text); for (const m of text.matchAll(/await (\w+)\(page, t2p/g)) { const fl = index[m[1]]; if (!fl || seen.has(m[1]) || inCondition.some(([a, b]) => m.index >= a && m.index <= b)) continue; for (const c of checkSites(fl.body)) sites.push({ kind: "inplace", file: relative(target, fl.path), src: fl.src, start: fl.start + c.start, end: fl.start + c.end, mutated: c.mutated, statement: c.statement, how: c.how, nested: true }); nested(fl.body, new Set([...seen, m[1]])); } };
      nested(body, new Set());
      continue;
    }
    if (st.def.kw !== "Then") continue;
    // A negative lookahead ("is not ...", "an amount other than ...") is not killed by another value: its lookahead is
    // inverted in place instead (rc7 re-check S2).
    const lookahead = /\(\?!/.test(st.def.body);
    const valueParam = st.def.params.length && /expect\(/.test(st.def.body) && !/\.not\./.test(st.def.body) && !lookahead;
    if (lookahead) {
      const src = readFileSync(join(target, st.def.file), "utf8");
      const lines = src.split("\n");
      const head = lines.slice(0, st.def.start).join("\n").length + 1;
      const body = lines.slice(st.def.start, st.def.end - 1).join("\n");
      sites.push({ kind: "inplace", file: st.def.file, src, start: head, end: head + body.length, mutated: body.replace("(?!", "(?="), statement: `${st.keyword} ${st.text}`, how: "negative lookahead inverted" });
    } else if (valueParam) {
      const fsrc = readFileSync(join(target, x.feature), "utf8");
      const fl = fsrc.split("\n");
      const line = fl[st.line - 1];
      const mutatedLine = st.def.params[0] === "int" ? line.replace(/(-?\d+|<[^<>]+>)(?!.*\d)/, "987654321") : line.replace(/"(?:[^"\\]|\\.)*"/, '"__t2p_mutant__"');
      sites.push({ kind: "feature", line: st.line, mutatedLine, statement: `${st.keyword} ${st.text}`, how: "expected value changed (in a copy of the feature)", mutated: mutatedLine !== line });
    } else {
      const src = readFileSync(join(target, st.def.file), "utf8");
      const lines = src.split("\n");
      const head = lines.slice(0, st.def.start).join("\n").length + 1;
      const body = lines.slice(st.def.start, st.def.end - 1).join("\n");
      for (const c of checkSites(body)) sites.push({ kind: "inplace", file: st.def.file, src, start: head + c.start, end: head + c.end, mutated: c.mutated, statement: `${st.keyword} ${st.text}: ${c.statement}`, how: c.how });
    }
  }
  return sites;
}
function mutateBdd(target, t, opts = {}) {
  const x = expandBdd(target).find((e) => e.name === t.name);
  if (!x) return { total: 0, mutated: 0, killed: 0, survived: [], notMutable: [], note: "scenario not found in the features" };
  guardMutation(target);
  const sites = bddSites(target, x);
  const mutable = sites.filter((s) => s.mutated);
  const full = opts.budget === "all" || t.levelDebt;
  const chosen = full ? mutable : mutable.slice(-1);
  const out = { budget: full ? "full" : "risk", total: sites.length, mutated: 0, killed: 0, survived: [], notMutable: sites.filter((s) => !s.mutated).map((s) => s.statement.slice(0, 120)) };
  const genSpec = (featureRel) => join(target, layoutOf(target).existing ? ".features-gen/tosca" : ".features-gen", `${featureRel}.spec.js`);
  const grep = `${escapeRe(t.name)}(?= @|$)`;
  for (const site of chosen) {
    let judged;
    if (site.kind === "feature") {
      const mutantRel = x.feature.replace(/\.feature$/, ".t2p-mutant.feature");
      const fl = readFileSync(join(target, x.feature), "utf8").split("\n");
      fl[site.line - 1] = site.mutatedLine;
      // The generated spec of the mutant feature is journaled too (as a new file), so a stopped run removes it.
      const at = { file: mutantRel.replace(/\\/g, "/"), from: site.line, to: site.line };
      judged = judgeMutant(() => (withFile(target, genSpec(mutantRel), undefined, () => withFile(target, join(target, mutantRel), fl.join("\n"), () => runTests(target, { ...opts, phase: "mutants", files: [escapeRe(basename(mutantRel)) + "\\.spec\\.js$"], grep }))).results[t.key] ?? []), at);
    } else {
      const content = site.src.slice(0, site.start) + site.mutated + site.src.slice(site.end);
      const from = lineOf(content, site.start);
      const at = { file: site.file.replace(/\\/g, "/"), from, to: from + (site.mutated.match(/\n/g)?.length ?? 0) };
      // Only this test's result (the gate setup project runs as a dependency and passes).
      judged = judgeMutant(() => (withFile(target, join(target, site.file), content, () => runTests(target, { ...opts, phase: "mutants", files: [escapeRe(basename(x.feature)) + "\\.spec\\.js$"], grep })).results[t.key] ?? []), at);
    }
    // As in Blueprint A: a surviving check in a reused block may not run in this scenario; a forced error tells.
    if (judged.verdict === "survived" && site.nested) {
      const probe = withFile(target, join(target, site.file), site.src.slice(0, site.start) + PROBE + site.src.slice(site.end), () => (runTests(target, { ...opts, phase: "mutants", files: [escapeRe(basename(x.feature)) + "\\.spec\\.js$"], grep }).results[t.key] ?? []).map((s) => s.status));
      if (probe.length && probe.every((s) => s === "passed")) { (out.notReached ||= []).push({ statement: site.statement.slice(0, 160), flow: site.file.replace(/\\/g, "/"), why: "not run by this test (for example a Tosca If branch it does not take)" }); continue; }
    }
    if (judged.verdict === "inconclusive") { (out.inconclusive ||= []).push({ statement: site.statement.slice(0, 160), how: site.how, statuses: judged.statuses, error: judged.error ? String(judged.error).slice(0, 200) : null }); continue; }
    out.mutated++;
    if (judged.verdict === "killed") out.killed++;
    else out.survived.push({ statement: site.statement.slice(0, 160), how: site.how, statuses: judged.statuses });
  }
  return out;
}

// Proof levels per ledger test (plan 6.1 section 17.3). Never rounds up: a gate counts only while the code it ran
// against is unchanged (codeHash), and only these values close a level: true, "full" (L3, every check), "yes (no
// lint)" (L1 without an ESLint config) and "n/a (Tosca passed)" (L6: no Tosca failure to match).
const CLOSES = new Set([true, "full", "yes (no lint)", "n/a (Tosca passed)"]);
export const closes = (v) => CLOSES.has(v);
export function proofLevels(t) {
  const g = t.gates ?? {};
  const run = current(g.run, t) ? g.run : null;
  const runs = run?.results ?? [];
  const L1 = g.typecheck && g.listed && g.lint !== false ? (g.lint == null ? "yes (no lint)" : true) : g.typecheck === undefined ? null : false;
  const L2 = g.checksMatch === undefined ? null : !!g.checksMatch;
  const m = current(g.mutationChecks, t) ? g.mutationChecks : null;
  let L3 = null;
  if (m) {
    const allKilled = m.mutated > 0 && m.killed === m.mutated;
    if (m.survived?.length) L3 = false;
    else if (m.inconclusive?.length) L3 = `inconclusive (${m.inconclusive.length} mutant${m.inconclusive.length === 1 ? "" : "s"} failed elsewhere)`;
    else if (allKilled && m.mutated + (m.notReached?.length ?? 0) === m.total) L3 = "full";
    else if (allKilled) L3 = `sampled (${m.mutated} of ${m.total} checks)`;
    else L3 = false;
  }
  // L4: the latest repetitions passed and no repetition failed since the code last changed.
  const st = current(g.stability, t) ? g.stability : null;
  const failedSince = (t.stabilityHistory ?? []).some((f) => f.codeHash && f.codeHash === t.codeHash);
  const L4 = st ? (st.passed && !failedSince ? true : false) : null;
  const tosca = current(g.tosca, t) ? g.tosca : null;
  let L5 = null;
  if (tosca) {
    if (tosca.match !== "same") L5 = false;
    else if (!tosca.buildConfirmed) L5 = "same verdict, build not confirmed";
    else if ((tosca.window?.agreeing ?? 1) < (tosca.window?.required ?? 1)) L5 = `same in ${tosca.window.agreeing} of ${tosca.window.required} Tosca runs`;
    else L5 = true;
  }
  const L6 = tosca ? (/fail|error/i.test(String(tosca.tosca)) ? (tosca.match === "same" && tosca.failedStepMatch === true) : "n/a (Tosca passed)") : null;
  const accepted = current(g.accepted, t) ? g.accepted : null;
  return { L1, L2, L3, L4, L5, L6, L7: accepted ? true : null, passedRun: runs.length > 0 && runs.every((r) => r.status === "passed") };
}

export function terminalStatus(t) {
  if (/^not-migrated:/.test(t.status ?? "")) return t.status.replace("not-migrated:", "");
  if (t.status === "covered") return "covered";
  const p = proofLevels(t);
  if (p.L7) return "accepted";
  const blocked = (current(t.gates?.run, t) ? t.gates.run.results : []).find((r) => r.blocked);
  if (blocked) return `open (blocked: ${blocked.blocked})`;
  const open = Object.entries({ L1: p.L1, L2: p.L2, L3: p.L3, L4: p.L4, L5: p.L5, L6: p.L6 }).filter(([, v]) => !closes(v));
  if (!open.length) return "migrated";
  return `open (${open.map(([k, v]) => `${k}${v === null || v === undefined ? " not run" : v === false ? " failed" : ` ${v}`}`).join(", ")})`;
}

// L3 headline: tests whose every check was mutated and killed, apart from sampled and inconclusive ones.
export function mutationRow(tests) {
  const l3 = tests.filter((t) => t.file).map((t) => proofLevels(t).L3);
  const full = l3.filter((v) => v === "full").length;
  const sampled = l3.filter((v) => /^sampled/.test(String(v))).length;
  const inconclusive = l3.filter((v) => /^inconclusive/.test(String(v))).length;
  const legacy = tests.filter((t) => t.gates?.mutation?.ok && !t.gates?.mutationChecks).length;
  return `${full} with every check proven${sampled ? `; ${sampled} sampled (not proven)` : ""}${inconclusive ? `; ${inconclusive} inconclusive (a mutant failed elsewhere)` : ""}${legacy ? `; one mutant per file (0.2.1): ${legacy}` : ""}`;
}

// verify's exit code: 1 a failure; 3 nothing failed but tests are blocked by configuration; else 0.
export function verifyExitCode(summary, { typecheck, listed, runOk, lintOk = null }) {
  // A check that could not run (no TypeScript or Playwright in the target) is not green (release review L9).
  if (typecheck === null || listed === null) return 1;
  // A failed stability repetition (H5) or an inconclusive mutant is not green either.
  const failed = lintOk === false || typecheck === false || listed === false || summary.checkMismatches?.length > 0 || (summary.mutationChecks?.survived ?? 0) > 0 || (summary.mutationChecks?.inconclusive ?? 0) > 0 || (summary.stability?.failed ?? 0) > 0 || (summary.run?.failed ?? 0) > 0;
  if (failed) return 1;
  if (runOk === false) return (summary.run?.blocked ?? 0) > 0 ? 3 : 1;
  return 0;
}

// For the unit suite only.
export const framesOfForTest = framesOf;
