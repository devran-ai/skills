// Applies the plan decisions that change files (project name, CI, session, personas) after generation, and says
// which decisions are only recorded. Never overwrites a file the team already owns.
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { requiredVariables } from "./verify.mjs";
import { isBdd, expandBdd } from "./bdd.mjs";
import { ciFiles } from "./ci.mjs";
import { dirs, layoutOf } from "./layout.mjs";

const personaKey = (p) => String(p).replace(/[^A-Za-z0-9]/g, "");
const PLACEHOLDER_HOST = "pega-test.example.com";

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, f.name); if (f.isDirectory()) walk(p, out); else if (f.name.endsWith(".ts")) out.push(p); }
  return out;
}

const readFileSafe = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
// Test code on disk: specs, and for Blueprint B every scenario expanded into the code it runs.
const testTexts = (target) => [...walk(dirs(target).tests).map((f) => readFileSync(f, "utf8")), ...(isBdd(target) ? expandBdd(target).map((x) => x.text) : [])];
// Personas the generated tests sign in as (signIn("...") calls), in first-use order.
export function signInPersonas(target) {
  const seen = new Set();
  for (const src of testTexts(target)) for (const m of src.matchAll(/signIn\("([^"]+)"\)/g)) seen.add(m[1]);
  return [...seen];
}


// M5 (rehearsal): values the Tosca configurations already hold (never a Password TCP): the origin, the Pega paths and the
// operator label per persona. Each filled value names its TCP in the generate output.
function fromTcps(configs = [], originTcps = new Set(), personas = []) {
  const tcps = [];
  for (const c of configs) for (const [k, v] of Object.entries(c.params ?? {})) if (!/password|secret/i.test(String(v.type ?? "")) && v.value && v.value !== "<t2p:secret>" && !/[{}]/.test(String(v.value))) tcps.push({ k, v: String(v.value) });
  const first = (test) => tcps.find(test);
  const out = { sources: [] };
  const o = first((x) => originTcps.has(x.k) && /^https?:\/\/[^/\s]+\/?$/i.test(x.v));
  if (o) { out.origin = o.v.replace(/\/+$/, ""); out.sources.push(`origin from Tosca TCP ${o.k}`); }
  const path = (re, name) => { const x = first((t) => re.test(t.k) && /^\//.test(t.v)); if (x) { (out.paths ||= {})[name] = x.v; out.sources.push(`${name} path from Tosca TCP ${x.k}`); } };
  path(/login.?path/i, "login"); path(/ping.?path/i, "ping"); path(/portal.?path/i, "portal");
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const p of personas) { const x = first((t) => /label/i.test(t.k) && norm(t.k).endsWith(norm(p))); if (x) { (out.labels ||= {})[p] = x.v; out.sources.push(`label of ${p} from Tosca TCP ${x.k}`); } }
  return out;
}

export function applyPlan(target, plan, { pega, newFiles, layout = null, configs = [], originTcps = new Set() }) {
  const applied = [], recorded = [];
  const envName = plan.environment ?? "test";
  if (pega) {
    // Environment file: persona keys and variable names prefilled from the generated sign-ins; values stay with the user.
    const envFile = join(dirs(target).config, "environments", `${envName}.json`);
    const current = existsSync(envFile) ? readFileSync(envFile, "utf8") : null;
    if (!current || current.includes(PLACEHOLDER_HOST)) {
      const base = current ? JSON.parse(current) : { name: envName, origin: `https://${PLACEHOLDER_HOST}`, paths: { login: "/prweb/", portal: "/prweb/app/[APPLICATION-ALIAS]", ping: "/prweb/PRRestService/monitor/pingservice/ping" }, gate: { intervalSeconds: 30, boundSeconds: 360 }, browser: { locale: "en-US", timezoneId: "Europe/Amsterdam" } };
      base.name = envName;
      base.session = plan.session ?? base.session ?? "login-per-test";
      const personas = signInPersonas(target);
      const known = fromTcps(configs, originTcps, personas);
      if (known.origin && (!current || base.origin.includes(PLACEHOLDER_HOST))) base.origin = known.origin;
      if (known.paths) base.paths = { ...base.paths, ...known.paths };
      if (personas.length) base.personas = Object.fromEntries(personas.map((p) => { const k = personaKey(p); return [k, [{ userVariable: `PEGA_USER_${k.toUpperCase()}_1`, passwordVariable: `PEGA_PASSWORD_${k.toUpperCase()}_1`, label: known.labels?.[p] ?? "[OPERATOR NAME SHOWN IN THE PORTAL]" }]]; }));
      mkdirSync(dirname(envFile), { recursive: true });
      writeFileSync(envFile, JSON.stringify(base, null, 2) + "\n");
      const left = [base.origin.includes(PLACEHOLDER_HOST) ? "origin" : null, /\[APPLICATION-ALIAS\]/.test(base.paths?.portal ?? "") ? "portal path" : null, Object.values(base.personas ?? {}).flat().some((a) => /^\[/.test(a.label)) ? "labels" : null].filter(Boolean);
      applied.push(`environment file ${layout?.configRoot ?? "config"}/environments/${envName}.json: personas ${personas.map(personaKey).join(", ") || "none"}, session ${base.session}${known.sources.length ? `; filled from Tosca: ${known.sources.join(", ")}` : ""}${left.length ? `; fill ${left.join(", ")}` : ""}. The user and password variables may name those of a shared lab file (DOTENV_PATH)`);
    } else if (plan.session) recorded.push(`session ${plan.session}: ${layout?.configRoot ?? "config"}/environments/${envName}.json is already filled; set "session" there`);
  }
  // A placeholder environment this run created is removed when the plan names another environment.
  const placeholder = join(dirs(target).config, "environments", "test.json");
  if (envName !== "test" && newFiles.some((f) => /(^|\/)config\/environments\/test\.json$/.test(f)) && existsSync(placeholder) && readFileSync(placeholder, "utf8").includes(PLACEHOLDER_HOST)) unlinkSync(placeholder);
  // Personas whose tests keep the Tosca login use the Tosca TCPs, not the environment file: say so.
  const kept = [...new Set(testTexts(target).flatMap((src) => [...src.matchAll(/setBuffer\("[^"]*[Pp]ersona[^"]*", "([^"]+)"\)/g)].map((m) => m[1])))].filter((p) => !signInPersonas(target).includes(p));
  if (kept.length) recorded.push(`persona(s) ${kept.join(", ")}: used only by tests that keep the Tosca login, so their credentials come from the Tosca TCPs and step secrets (${layout?.existing ? ".env.tosca.example" : ".env.example"}), not from the environment file`);
  // .env.example: every variable name the tests need.
  const vars = requiredVariables(target, envName);
  // An existing project keeps its own .env.example: the migration's variable names go to .env.tosca.example.
  const envExample = layout?.existing ? ".env.tosca.example" : ".env.example";
  writeFileSync(join(target, envExample), `# Copy to .env (never commit .env) or point DOTENV_PATH to a shared lab file. Names only: values come from your password manager or the CI secret store.\nTEST_ENV=${envName}\n${vars.map((v) => `${v}=`).join("\n")}\n`);
  applied.push(`${envExample} lists ${vars.length} variable(s)`);
  // Project name: only in a package.json this run created.
  if (plan.projectName && newFiles.includes("package.json")) {
    const pj = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
    pj.name = plan.projectName;
    writeFileSync(join(target, "package.json"), JSON.stringify(pj, null, 2) + "\n");
    applied.push(`project name ${plan.projectName}`);
  } else if (plan.projectName) recorded.push(`project name ${plan.projectName}: package.json already existed and was not changed`);
  // CI pipeline for the chosen provider, never over an existing file.
  const pwVersion = (() => { try { return JSON.parse(readFileSync(join(target, "package.json"), "utf8")).devDependencies?.["@playwright/test"] ?? "1.65.0"; } catch { return "1.65.0"; } })();
  // An existing project: its own npm scripts are untouched, the migration's are tosca:*; its CI stays its own, so the
  // pipeline is written as an example to merge (migration/ci-example/).
  const cis = plan.ci ? ciFiles({ provider: plan.ci, vars, env: envName, pega, bdd: isBdd(target), playwrightVersion: pwVersion, scripts: layout?.existing ? "tosca" : null, projects: layout?.existing ? (layoutOf(target).projects ?? []).filter((p) => !/^tosca-(gate|framework|contract|auth)/.test(p)) : [...readFileSafe(join(dirs(target).support, "projects.ts")).matchAll(/name: "([^"]+)"/g)].map((m) => m[1]) })?.map((c) => (layout?.existing ? { ...c, path: `migration/ci-example/${c.path}` } : c)) : null;
  if (cis) {
    for (const ci of cis) {
      if (!existsSync(join(target, ci.path))) { mkdirSync(dirname(join(target, ci.path)), { recursive: true }); writeFileSync(join(target, ci.path), ci.text); applied.push(`CI ${plan.ci}: ${ci.path}`); }
      else recorded.push(`CI ${plan.ci}: ${ci.path} exists and was not changed`);
    }
    applied.push(`CI ${plan.ci}: set the ${plan.ci === "github-actions" ? "runner label (T2P_RUNNER)" : "agent pool and variable group"} and the ${vars.length} secret(s) listed in docs/ci.md; commit package-lock.json (npm ci needs it)`);
  } else if (plan.ci && plan.ci !== "none") recorded.push(`CI ${plan.ci}: no template yet in this version`);
  if (plan.mutationBudget) recorded.push(`mutation budget ${plan.mutationBudget}: used by t2p verify --mutate-checks ${plan.mutationBudget === "full" ? "all" : plan.mutationBudget === "later" ? "(not run now; L3 stays open)" : "risk"}`);
  for (const d of plan.decisions ?? []) if (/level ?debt|redesign/i.test(d.decision ?? "")) recorded.push(`level debt: ${d.value} (follow-up after the migration; not applied by generation)`);
  return { applied, recorded };
}
