// t2p detect-target (plan section 5): a static profile of an existing Playwright project. It executes nothing
// (the optional --probe runs `playwright test --list` with its output in a temporary folder, on the user's yes).
// Every finding has a value, evidence (file:line) and a confidence. Conflicts are raised only for correctness or
// compatibility; everything else is followed or given as advice.
import { existsSync, readFileSync, readdirSync, statSync, mkdtempSync } from "node:fs";
import { join, relative, dirname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

export const FLOOR = "1.44.0";
const SKIP = new Set(["node_modules", ".git", "test-results", "playwright-report", "blob-report", ".features-gen", "dist", "build", "coverage", ".next", "out"]);
function walk(dir, re, out = [], depth = 0) {
  if (!existsSync(dir) || depth > 8) return out;
  for (const e of readdirSync(dir)) {
    if (SKIP.has(e) || (e.startsWith(".") && e !== ".github")) continue;
    const p = join(dir, e);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, re, out, depth + 1);
    else if (re.test(e)) out.push(p);
  }
  return out;
}
const read = (f) => { try { return readFileSync(f, "utf8"); } catch { return ""; } };
const lineOf = (text, index) => text.slice(0, index).split("\n").length;
export const cmpVersion = (a, b) => { const p = (v) => String(v ?? "0").replace(/^[^\d]*/, "").split(/[.-]/).slice(0, 3).map((x) => Number(x) || 0); const [x, y] = [p(a), p(b)]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

export function detectTarget(target, { probe = false } = {}) {
  const root = resolve(target);
  const rel = (f) => relative(root, f).replace(/\\/g, "/") || ".";
  const ev = (file, text, re) => { const m = re.exec(text); return m ? `${rel(file)}:${lineOf(text, m.index)}` : rel(file); };
  const f = {}; // finding -> { value, evidence: [], confidence }
  const put = (k, value, evidence, confidence) => { f[k] = { value, evidence: [].concat(evidence ?? []).filter(Boolean), confidence }; };
  const conflicts = [], advice = [];

  // Package: the nearest package.json with @playwright/test (monorepo: the target itself, else a child package).
  const pkgs = walk(root, /^package\.json$/).filter((p) => /"@playwright\/test"/.test(read(p)));
  const pkgFile = pkgs.find((p) => dirname(p) === root) ?? pkgs.sort((a, b) => a.split(/[\\/]/).length - b.split(/[\\/]/).length)[0] ?? null;
  const pkg = pkgFile ? JSON.parse(read(pkgFile)) : null;
  const dep = (n) => pkg?.devDependencies?.[n] ?? pkg?.dependencies?.[n] ?? null;
  const projectRoot = pkgFile ? dirname(pkgFile) : root;
  put("package", pkgFile ? rel(pkgFile) : null, pkgFile ? ev(pkgFile, read(pkgFile), /"@playwright\/test"/) : [], pkgFile ? "high" : "high");
  if (pkgs.length > 1) put("monorepo", pkgs.map(rel), pkgs.map(rel), "high");
  const pwVersion = dep("@playwright/test");
  put("runner", pkgFile ? { name: "@playwright/test", version: pwVersion } : null, pkgFile ? ev(pkgFile, read(pkgFile), /"@playwright\/test"/) : [], pkgFile ? "high" : "high");
  if (!pkgFile) return { format: 1, target: root, playwright: false, findings: f, conflicts: [{ topic: "runner", issue: "no package.json with @playwright/test: this is not a Playwright project", resolution: "generate a new project (the default path)" }], advice, layout: null };
  if (pwVersion && cmpVersion(pwVersion, FLOOR) < 0) conflicts.push({ topic: "version", issue: `@playwright/test ${pwVersion} is below the supported floor ${FLOOR}`, resolution: "upgrade patch to the version the generated code is proven on (recommended), or stop", evidence: f.runner.evidence });

  // Language: TypeScript when a tsconfig or .ts tests exist.
  const tsconfigFile = ["tsconfig.json", "tsconfig.e2e.json", "tsconfig.test.json"].map((n) => join(projectRoot, n)).find(existsSync) ?? null;
  const tsFiles = walk(projectRoot, /\.ts$/).filter((p) => !/\.d\.ts$/.test(p));
  put("language", tsconfigFile || tsFiles.length ? "typescript" : "javascript", tsconfigFile ? rel(tsconfigFile) : tsFiles[0] ? rel(tsFiles[0]) : [], "high");

  // Config.
  const cfgFile = ["playwright.config.ts", "playwright.config.mts", "playwright.config.js", "playwright.config.mjs", "playwright.config.cjs"].map((n) => join(projectRoot, n)).find(existsSync) ?? null;
  const cfg = cfgFile ? read(cfgFile) : "";
  put("config", cfgFile ? rel(cfgFile) : null, cfgFile ? rel(cfgFile) : [], cfgFile ? "high" : "high");
  const strOpt = (name) => { const m = new RegExp(`\\b${name}\\s*:\\s*(['"\`])([^'"\`]+)\\1`).exec(cfg); return m ? { value: m[2], evidence: `${rel(cfgFile)}:${lineOf(cfg, m.index)}` } : null; };
  const testDir = strOpt("testDir");
  put("testDir", testDir?.value ?? ".", testDir?.evidence ?? (cfgFile ? rel(cfgFile) : []), testDir ? "high" : "medium");
  const tm = /\btestMatch\s*:\s*([^\n,]+(?:\[[^\]]*\])?)/.exec(cfg);
  put("testMatch", tm ? tm[1].trim() : "default (**/*.@(spec|test).?(c|m)[jt]s?(x))", tm ? `${rel(cfgFile)}:${lineOf(cfg, tm.index)}` : [], tm ? "high" : "high");
  if (tm && !/spec/.test(tm[1])) conflicts.push({ topic: "testMatch", issue: `testMatch ${tm[1].trim()} does not match *.spec.ts: the generated tests would not be found`, resolution: "the generated projects set their own testMatch (patch adds them as projects)", evidence: [`${rel(cfgFile)}:${lineOf(cfg, tm.index)}`] });
  const tid = strOpt("testIdAttribute");
  put("testIdAttribute", tid?.value ?? "data-testid (default)", tid?.evidence ?? [], tid ? "high" : "high");
  const projects = [...cfg.matchAll(/\{\s*name\s*:\s*(['"`])([^'"`]+)\1/g)].map((m) => ({ name: m[2], evidence: `${rel(cfgFile)}:${lineOf(cfg, m.index)}` }));
  put("projects", projects.map((p) => p.name), projects.map((p) => p.evidence), cfgFile ? "medium" : "low");
  const reporters = [...new Set([...cfg.matchAll(/\[\s*['"`](list|line|dot|html|json|junit|blob|github|null)['"`]/g), ...cfg.matchAll(/reporter\s*:\s*['"`](\w+)['"`]/g)].map((m) => m[1]))];
  put("reporters", reporters.length ? reporters : ["list (default)"], cfgFile ? ev(cfgFile, cfg, /reporter/) : [], reporters.length ? "high" : "medium");
  put("baseURL", strOpt("baseURL")?.value ?? null, strOpt("baseURL")?.evidence ?? [], "medium");
  put("webServer", /\bwebServer\s*:/.test(cfg), cfgFile && /\bwebServer\s*:/.test(cfg) ? ev(cfgFile, cfg, /\bwebServer\s*:/) : [], "high");

  // Code style: page objects, fixtures, flows.
  const code = [...tsFiles, ...walk(projectRoot, /\.(m?js)$/).filter((p) => !/playwright\.config|eslint\.config/.test(p))];
  const hits = (re) => code.filter((p) => re.test(read(p)));
  const pom = hits(/class\s+\w+[\s\S]{0,400}?\b(page|Page)\b/);
  const fieldLocators = code.filter((p) => /constructor\s*\(\s*(private|public|readonly|protected)\s+(readonly\s+)?page\b/.test(read(p)) && /^\s*(readonly\s+|private\s+|public\s+)*\w+\s*=\s*this\.page\.(locator|getBy)/m.test(read(p)));
  put("pageObjects", pom.length ? { files: pom.length, folder: [...new Set(pom.map((p) => rel(dirname(p))))].slice(0, 3) } : null, pom.slice(0, 3).map((p) => ev(p, read(p), /class\s+\w+/)), pom.length ? "medium" : "medium");
  const fixtures = hits(/\.extend\s*<|\.extend\s*\(\{|mergeTests\s*\(/);
  const fixtureExport = fixtures.find((p) => /export\s+(const|\{)[^;]*\btest\b/.test(read(p))) ?? null;
  put("fixtures", fixtureExport ? { module: rel(fixtureExport), exportsTest: true } : fixtures.length ? { module: rel(fixtures[0]), exportsTest: false } : null, fixtures.slice(0, 3).map((p) => ev(p, read(p), /\.extend|mergeTests/)), fixtures.length ? "high" : "medium");
  const flowDirs = [...new Set(code.map((p) => rel(dirname(p))).filter((d) => /(^|[\\/])(flows?|steps|actions|tasks|workflows)([\\/]|$)/i.test(d) && !/\.github/.test(d)))];
  put("flows", flowDirs.length ? flowDirs.slice(0, 3) : null, flowDirs.slice(0, 3), flowDirs.length ? "medium" : "low");
  const features = walk(projectRoot, /\.feature$/);
  const bddDep = dep("playwright-bdd") ? "playwright-bdd" : dep("@cucumber/cucumber") ? "@cucumber/cucumber" : null;
  put("bdd", features.length || bddDep ? { tool: bddDep, features: features.length } : null, [...(bddDep ? [ev(pkgFile, read(pkgFile), new RegExp(`"${bddDep.replace("/", "\\/")}"`))] : []), ...features.slice(0, 2).map(rel)], features.length || bddDep ? "high" : "high");

  // Data and environment loaders.
  const env = [dep("dotenv") ? "dotenv" : null, hits(/process\.loadEnvFile|process\.env\./).length ? "process.env" : null, existsSync(join(projectRoot, ".env.example")) ? ".env.example" : null, existsSync(join(projectRoot, "config", "environments")) ? "config/environments/" : null].filter(Boolean);
  put("environment", env, [...hits(/process\.env\./).slice(0, 2).map((p) => ev(p, read(p), /process\.env\./))], env.length ? "medium" : "low");
  const dataDirs = [...new Set(walk(projectRoot, /\.(json|csv|ya?ml)$/).map((p) => rel(dirname(p))).filter((d) => /(^|[\\/])(data|fixtures|test-data|testdata)([\\/]|$)/i.test(d)))];
  put("data", dataDirs.slice(0, 3), dataDirs.slice(0, 3), dataDirs.length ? "medium" : "low");

  // Lint and tsconfig.
  const eslintFile = ["eslint.config.mjs", "eslint.config.js", "eslint.config.ts", ".eslintrc.json", ".eslintrc.js", ".eslintrc.cjs", ".eslintrc"].map((n) => join(projectRoot, n)).find(existsSync) ?? null;
  put("lint", eslintFile ? { file: rel(eslintFile), playwrightPlugin: !!dep("eslint-plugin-playwright"), typescriptEslint: dep("typescript-eslint") ?? dep("@typescript-eslint/parser") } : null, eslintFile ? rel(eslintFile) : [], "high");
  const tsc = tsconfigFile ? read(tsconfigFile) : "";
  const tsTarget = /"target"\s*:\s*"([^"]+)"/i.exec(tsc)?.[1] ?? null;
  const udcf = /"useDefineForClassFields"\s*:\s*(true|false)/.exec(tsc)?.[1] ?? null;
  // TypeScript defaults useDefineForClassFields to true for target ES2022 or later, including ESNext.
  const defineFields = udcf ? udcf === "true" : !!tsTarget && /^(es20(2[2-9]|[3-9]\d)|esnext)$/i.test(tsTarget);
  put("tsconfig", tsconfigFile ? { file: rel(tsconfigFile), target: tsTarget, useDefineForClassFields: udcf ?? `default (${defineFields})`, include: /"include"\s*:\s*\[([^\]]*)\]/.exec(tsc)?.[1]?.replace(/\s+/g, " ").trim() ?? "default" } : null, tsconfigFile ? rel(tsconfigFile) : [], "high");
  if (fieldLocators.length && defineFields) conflicts.push({ topic: "class-field locators", issue: `${fieldLocators.length} page object(s) initialise locators as class fields from a constructor parameter property while useDefineForClassFields is on: the fields run before this.page is set (Playwright 1.65 with TypeScript class-field semantics)`, resolution: "set locators in the constructor (the generated screens do); patch the existing classes only on yes", evidence: fieldLocators.slice(0, 5).map((p) => ev(p, read(p), /=\s*this\.page\.(locator|getBy)/)) });
  const tsv = dep("typescript");
  const tse = dep("typescript-eslint") ?? dep("@typescript-eslint/parser");
  if (tsv && tse && cmpVersion(tsv, "6.1.0") >= 0) conflicts.push({ topic: "typescript-eslint", issue: `TypeScript ${tsv} with typescript-eslint ${tse}: check that this typescript-eslint version supports TypeScript ${tsv} before linting the generated code`, resolution: "pin TypeScript to the newest version the installed typescript-eslint supports, or upgrade typescript-eslint", evidence: [ev(pkgFile, read(pkgFile), /"typescript"/)] });
  const node = pkg?.engines?.node ?? (existsSync(join(projectRoot, ".nvmrc")) ? read(join(projectRoot, ".nvmrc")).trim() : null);
  put("node", node, node ? (pkg?.engines?.node ? ev(pkgFile, read(pkgFile), /"engines"/) : ".nvmrc") : [], node ? "high" : "low");
  if (node && /(^|[^\d])(1[0-9]|20)(\.|$|\D)/.test(node) && !/2[2-9]/.test(node)) advice.push({ topic: "node", advice: `Node ${node}: Node 20 is past its end of life; Playwright 1.65 declares node >= 20 but is tested on 22, 24 and 26. Move to 22 or 24.` });

  // CI files.
  const ci = [...(existsSync(join(projectRoot, ".github", "workflows")) ? readdirSync(join(projectRoot, ".github", "workflows")).filter((x) => /\.ya?ml$/.test(x)).map((x) => `.github/workflows/${x}`) : []), ...["azure-pipelines.yml", ".gitlab-ci.yml", "Jenkinsfile", "bitbucket-pipelines.yml"].filter((x) => existsSync(join(projectRoot, x)))];
  put("ci", ci.length ? ci : null, ci, "high");

  // Existing Pega helpers.
  const pega = hits(/data-test-id|prweb|\bpz[A-Z]\w+|\bpy[A-Z]\w+|Constellation|pega/i).filter((p) => /pega|prweb|data-test-id/i.test(read(p)));
  put("pegaHelpers", pega.length ? pega.slice(0, 5).map(rel) : null, pega.slice(0, 3).map((p) => ev(p, read(p), /pega|prweb|data-test-id/i)), pega.length ? "medium" : "medium");

  // Optional probe: test discovery, output in a temporary folder.
  if (probe) {
    const out = mkdtempSync(join(tmpdir(), "t2p-probe-"));
    const cli = join(projectRoot, "node_modules", "@playwright", "test", "cli.js");
    if (existsSync(cli)) {
      const r = spawnSync(process.execPath, [cli, "test", "--list", "--reporter=list", `--output=${out}`], { cwd: projectRoot, encoding: "utf8", env: { ...process.env, PLAYWRIGHT_HTML_OUTPUT_DIR: join(out, "report") } });
      const m = /Total: (\d+) tests? in (\d+) files?/.exec(r.stdout + r.stderr);
      put("probe", { ok: r.status === 0, tests: m ? Number(m[1]) : 0, files: m ? Number(m[2]) : 0, output: out }, [], "high");
    } else put("probe", { ok: false, note: "Playwright is not installed in the project (npm ci there first)" }, [], "high");
  }

  // Where generated code goes: follow the project. Tests under its testDir, code next to its own source.
  const srcRoot = existsSync(join(projectRoot, "src")) ? "src/tosca" : "tosca";
  const testBase = (testDir?.value ?? ".").replace(/^\.\/?/, "").replace(/\/$/, "");
  const layout = { projectRoot: rel(projectRoot), srcRoot, testsRoot: `${testBase ? `${testBase}/` : ""}tosca`, fixtureBase: fixtureExport && f.fixtures.value.exportsTest ? rel(fixtureExport) : null };
  return { format: 1, target: root, playwright: true, findings: f, conflicts, advice, layout };
}

export function profileMarkdown(p) {
  const L = ["# Existing project profile", "", `Target: \`${p.target}\`. Static analysis: nothing was run${p.findings.probe ? " except the --list probe (output in a temporary folder)" : ""}.`, ""];
  if (!p.playwright) { L.push("**Not a Playwright project.**", "", ...p.conflicts.map((c) => `- ${c.issue}. ${c.resolution}.`)); return L.join("\n") + "\n"; }
  L.push("| Finding | Value | Evidence | Confidence |", "|---|---|---|---|");
  for (const [k, v] of Object.entries(p.findings)) L.push(`| ${k} | ${String(typeof v.value === "object" && v.value !== null ? JSON.stringify(v.value) : v.value ?? "none").replace(/\|/g, "/")} | ${v.evidence.join(", ") || "-"} | ${v.confidence} |`);
  L.push("", "## Conflicts (correctness or compatibility only)", "", ...(p.conflicts.length ? p.conflicts.map((c) => `- **${c.topic}:** ${c.issue}. Resolution: ${c.resolution}.${c.evidence?.length ? ` Evidence: ${c.evidence.join(", ")}.` : ""}`) : ["None."]), "");
  L.push("## Advice", "", ...(p.advice.length ? p.advice.map((a) => `- **${a.topic}:** ${a.advice}`) : ["None."]), "");
  L.push("## Where the migration goes (following the project)", "", `- Tests: \`${p.layout.testsRoot}/\` (under the project's testDir).`, `- Screens, flows, data, the Pega layer and support code: \`${p.layout.srcRoot}/\`.`, `- Fixtures: ${p.layout.fixtureBase ? `the generated fixture extends the project's own \`test\` from \`${p.layout.fixtureBase}\`` : "the generated fixture extends @playwright/test"}.`, "- Environment files and the rendering contract: `" + p.layout.srcRoot + "/config/` (the project's own config folder stays as it is).", "- Existing files are changed only by patches in `migration/patches/`, shown first and applied only on yes (`t2p apply-patches --target <dir>`).", "");
  return L.join("\n") + "\n";
}
