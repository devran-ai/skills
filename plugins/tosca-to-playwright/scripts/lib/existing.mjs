// M7: generation into an existing Playwright project (plan section 5). The generated files move to the places
// detect-target chose, their imports are rewritten, and every change to a file the project owns becomes a patch
// in migration/patches/: shown first, applied only on yes (--apply-patches), and never over a file that changed since.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { relocate, rewriteImports, relFrom } from "./layout.mjs";
import { cmpVersion } from "./target.mjs";

const OWNED = /^(playwright\.config\.(ts|js|mjs)|package\.json|tsconfig\.json|eslint\.config\.mjs|\.gitignore|README\.md|\.env\.example)$/;

// Our Playwright projects for the project's config to spread: own testDir, no inherited testIgnore, no retries.
function projectsFile(l, { pega, bdd, projectWorkers }) {
  const dir = l.testsRoot;
  const head = `// Created by tosca-to-playwright: the projects of the migrated Tosca tests. The project's playwright.config spreads
// them (patch in migration/patches). Each sets its own testDir and testIgnore, no retries (a flaky test fails) and the
// Pega layer's test id attribute, so the project's own settings for its other tests stay as they are.
import type { PlaywrightTestProject } from '@playwright/test';
${bdd ? "import { defineBddConfig } from 'playwright-bdd';\n" : ""}${pega ? "import { maxWorkers, readEnvVariable, tryLoadEnvironment } from './config/settings';\n" : ""}import { t2pProjects } from './support/projects';
`;
  const bddDir = bdd ? `\nconst featureTests = defineBddConfig({ outputDir: '.features-gen/tosca', features: '${l.featuresRoot}/**/*.feature', steps: ['${l.stepsRoot}/**/*.ts', '${l.srcRoot}/fixtures/bdd.ts'] });\n` : "";
  if (!pega) return `${head}${bddDir}
const own = { retries: 0, timeout: 5 * 60_000, testIgnore: [] as string[]${projectWorkers ? ", workers: 1" : ""} };
export const toscaProjects: PlaywrightTestProject[] = t2pProjects.map((p) => ({ ...p, name: \`tosca-\${p.name}\`, ...own, testDir: ${bdd ? "featureTests" : `'${dir}'`} }));
`;
  return `${head}${bddDir}
// Loaded lazily: without TEST_ENV the config still loads, so the project's own tests run as before; the migrated tests
// then fail with the missing environment named, at their first fixture.
const environment = tryLoadEnvironment();
const storageState = environment?.session === 'storage-state';
const testDir = '${dir}';
const use = { testIdAttribute: 'data-testid', ...(environment ? { locale: environment.browser.locale, timezoneId: environment.browser.timezoneId } : {}) };
// One account per persona per worker: the migrated projects never run with more workers than the smallest pool.
const workers = environment ? Math.min(maxWorkers(environment), Number(readEnvVariable('WORKERS') ?? 1)) : 1;
const own = { retries: 0, timeout: 5 * 60_000, testIgnore: [] as string[]${projectWorkers ? ", workers" : ""} };
const after = [storageState ? 'tosca-auth' : 'tosca-gate'];

export const toscaProjects: PlaywrightTestProject[] = [
  { name: 'tosca-gate', testDir, testMatch: 'setup/gate.setup.ts', use, ...own },
  ...(storageState
    ? [
        { name: 'tosca-auth', testDir, testMatch: 'setup/auth.setup.ts', dependencies: ['tosca-gate'], teardown: 'tosca-auth-cleanup', use: { ...use, trace: 'off' as const, screenshot: 'off' as const, video: 'off' as const }, ...own },
        { name: 'tosca-auth-cleanup', testDir, testMatch: 'setup/auth.teardown.ts', use, ...own },
      ]
    : []),
  { name: 'tosca-framework', testDir, testMatch: 'framework/**/*.spec.ts', use, ...own },
  ...t2pProjects.map((p) => ({ ...p, name: \`tosca-\${p.name}\`, ...own, testDir: ${bdd ? "featureTests" : "testDir"}, ${bdd ? "" : "testIgnore: ['setup/**', 'framework/**', 'contract/**'], "}dependencies: after, use: { ...use, ...p.use } })),
  { name: 'tosca-contract', testDir, testMatch: 'contract/**/*.spec.ts', dependencies: after, use, ...own },
];
`;
}

// The project's config: import the projects, spread them, and keep the migrated tests out of its own projects.
function patchConfig(text, l, cfgRel) {
  const imp = `import { toscaProjects } from '${relFrom(cfgRel, `${l.srcRoot}/projects.tosca`)}';\n`;
  if (text.includes("toscaProjects")) return null;
  let out = text;
  const lastImport = [...out.matchAll(/^import [^\n]*\n/gm)].pop();
  out = lastImport ? out.slice(0, lastImport.index + lastImport[0].length) + imp + out.slice(lastImport.index + lastImport[0].length) : imp + out;
  const ignore = `'**/${l.testsRoot}/**'`;
  const def = /defineConfig\(\{\n/.exec(out);
  if (!def) return { text: out, note: "no defineConfig({ ... }) found: add `...toscaProjects` to projects and the testIgnore by hand" };
  let note = null;
  if (/^\s{2}testIgnore\s*:/m.test(out.slice(def.index))) note = `the config already has a top-level testIgnore: add ${ignore} to it by hand, or the project's own projects also run the migrated tests`;
  else out = out.slice(0, def.index + def[0].length) + `  // The migrated Tosca tests run only in their own projects (toscaProjects).\n  testIgnore: [${ignore}],\n` + out.slice(def.index + def[0].length);
  if (/^\s{2}projects\s*:\s*\[/m.test(out)) out = out.replace(/^(\s{2}projects\s*:\s*\[)/m, `$1\n    ...toscaProjects,`);
  else out = out.replace(/\n\}\);\s*$/, `\n  // Before the migration this config had no projects: 'default' keeps the existing tests running as before.\n  projects: [{ name: 'default' }, ...toscaProjects],\n});\n`);
  return { text: out, note };
}

function patchPackage(text, l, { pega, bdd, projects, deps, workersFlag }) {
  const pj = JSON.parse(text);
  const before = JSON.stringify(pj);
  pj.devDependencies = { ...(pj.devDependencies ?? {}) };
  for (const [k, v] of Object.entries(deps)) if (!pj.devDependencies[k] && !pj.dependencies?.[k]) pj.devDependencies[k] = v;
  const g = bdd ? "bddgen && " : "";
  const proj = projects.map((p) => `--project=${p}`).join(" ");
  pj.scripts = { ...(pj.scripts ?? {}), "tosca:check": `node ${l.scriptsRoot}/check-ci.mjs && tsc --noEmit -p ${l.tsconfig} && ${g}playwright test --list ${proj}${pega ? " && playwright test --project=tosca-framework" : ""}`, "tosca:test": `${g}playwright test ${proj}${workersFlag ? " --workers=1" : ""}`, ...(pega ? { "tosca:contract": "playwright test --project=tosca-contract" } : {}), "tosca:scan-secrets": `node ${l.scriptsRoot}/scan-secrets.mjs` };
  return JSON.stringify(pj) === before ? null : { text: JSON.stringify(pj, null, 2) + "\n" };
}

// tsconfig for the migrated code (strict, Bundler resolution), extending the project's own when there is one.
function tsconfigTosca(l, hasRoot) {
  return JSON.stringify({ ...(hasRoot ? { extends: "./tsconfig.json" } : {}), compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler", strict: true, noUncheckedIndexedAccess: true, noImplicitOverride: true, useDefineForClassFields: true, skipLibCheck: true, noEmit: true, types: ["node"] }, include: [`${l.srcRoot}/**/*.ts`, `${l.testsRoot}/**/*.ts`] }, null, 2) + "\n";
}

// Unified diff of two texts (whole-file context is fine for configuration files).
export function unifiedDiff(rel, a, b) {
  const x = a.split("\n"), y = b.split("\n");
  const n = x.length, m = y.length, dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const lines = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { lines.push(` ${x[i]}`); i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) lines.push(`+${y[j++]}`);
    else lines.push(`-${x[i++]}`);
  }
  return `--- a/${rel}\n+++ b/${rel}\n@@ -1,${n} +1,${m} @@\n${lines.join("\n")}\n`;
}

export function toExisting(target, files, built, l, { profile, playwrightVersion }) {
  const pega = !!built.gen?.pega, bdd = !!built.bdd;
  const out = {}, patches = [], notes = [];
  const oldRels = Object.keys(files);
  for (const [rel, content] of Object.entries(files)) {
    if (OWNED.test(rel)) {
      if (rel === "README.md") out[`${l.srcRoot}/README.md`] = content;
      continue;
    }
    const nr = relocate(rel, l);
    let c = /\.(ts|mjs)$/.test(rel) ? rewriteImports(content, rel, nr, oldRels, l) : content;
    // Follow the project: the generated fixture extends the project's own test when it exports one.
    if (rel === "src/fixtures/test.ts" && l.fixtureBase) {
      c = c.replace(/import \{ ([^}]*)\btest as base, expect \} from '@playwright\/test';/, (m, rest) => `import { ${rest}expect } from '@playwright/test';\nimport { test as base } from '${relFrom(nr, l.fixtureBase.replace(/\.(ts|js|mjs)$/, ""))}';`);
      notes.push(`the generated fixture extends the project's own test (${l.fixtureBase})`);
    }
    // The environment files and the contract live in the migration's own folder (S15).
    if (rel === "src/config/settings.ts" || rel === "scripts/scan-secrets.mjs") c = c.replace(/(const configFolder = )'config';/, `$1'${l.configRoot}';`);
    out[nr] = c;
  }
  const projectNames = [...(built.files["src/support/projects.ts"] ?? "").matchAll(/name: "([^"]+)"/g)].map((m) => m[1]);
  // testProject.workers exists from Playwright 1.52; older runners get --workers=1 in tosca:test and verify.
  const runnerVersion = profile.findings?.runner?.value?.version ?? playwrightVersion ?? "1.65.0";
  const projectWorkers = cmpVersion(runnerVersion, "1.52.0") >= 0;
  out[`${l.srcRoot}/projects.tosca.ts`] = projectsFile(l, { pega, bdd, projectWorkers });
  out[l.tsconfig] = tsconfigTosca(l, existsSync(join(target, "tsconfig.json")));
  // Patches to files the project owns.
  const cfgRel = ["playwright.config.ts", "playwright.config.mjs", "playwright.config.js"].find((f) => existsSync(join(target, f)));
  if (cfgRel) {
    const base = readFileSync(join(target, cfgRel), "utf8");
    const p = patchConfig(base, l, cfgRel);
    if (p) { patches.push({ file: cfgRel, base, text: p.text, why: "spread the migrated projects and keep the migrated tests out of the project's own projects" }); if (p.note) notes.push(p.note); }
  }
  const pkgBase = readFileSync(join(target, "package.json"), "utf8");
  const deps = { ...(pega ? { "@types/node": "24.19.2" } : {}), ...(bdd ? { "playwright-bdd": "9.2.1" } : {}), typescript: "6.0.3" };
  const pk = patchPackage(pkgBase, l, { pega, bdd, projects: projectNames.map((n) => `tosca-${n}`), deps, workersFlag: !projectWorkers });
  if (pk) patches.push({ file: "package.json", base: pkgBase, text: pk.text, why: "tosca:check, tosca:test, tosca:scan-secrets scripts and the packages the migrated code needs" });
  const gi = existsSync(join(target, ".gitignore")) ? readFileSync(join(target, ".gitignore"), "utf8") : "";
  const want = [".env", "playwright/.auth/", "migration/runs/", ...(bdd ? [".features-gen/"] : [])].filter((x) => !gi.split(/\r?\n/).includes(x));
  if (want.length) patches.push({ file: ".gitignore", base: gi, text: `${gi}${gi && !gi.endsWith("\n") ? "\n" : ""}# tosca-to-playwright\n${want.join("\n")}\n`, why: "never commit secrets, sign-in states, verify run outputs or generated feature tests" });
  // The project's tsconfig: only when it would compile the migrated code with a resolution it cannot use.
  if (existsSync(join(target, "tsconfig.json"))) {
    const ts = readFileSync(join(target, "tsconfig.json"), "utf8");
    if (/"moduleResolution"\s*:\s*"(node16|nodenext)"/i.test(ts) && !/"include"/.test(ts.replace(/"include"\s*:\s*\[[^\]]*"(src|e2e|tests)[^\]]*\]/, ""))) notes.push(`the project's tsconfig uses Node16/NodeNext resolution: the migrated code is checked with ${l.tsconfig}; exclude ${l.srcRoot} and ${l.testsRoot} from the project's own tsc if it includes them`);
  }
  for (const c of profile.conflicts ?? []) notes.push(`conflict ${c.topic}: ${c.issue}`);
  // Tosca configuration projects are prefixed with tosca- so they never clash with the project's own names.
  return { files: out, patches, notes, workersFlag: !projectWorkers, projectNames: [...(pega ? ["tosca-gate", "tosca-framework", "tosca-contract"] : []), ...projectNames.map((n) => `tosca-${n}`)] };
}

export function savePatches(target, patches) {
  mkdirSync(join(target, "migration", "patches"), { recursive: true });
  const index = [];
  for (const p of patches) {
    const name = p.file.replace(/[\\/]/g, "_");
    writeFileSync(join(target, "migration", "patches", `${name}.diff`), unifiedDiff(p.file, p.base, p.text));
    writeFileSync(join(target, "migration", "patches", `${name}.patched`), p.text);
    index.push({ file: p.file, why: p.why, diff: `migration/patches/${name}.diff`, baseHash: hash(p.base) });
  }
  writeFileSync(join(target, "migration", "patches", "index.json"), JSON.stringify(index, null, 2));
  return index;
}
// Apply saved patches only where the file is still exactly what the patch was made from.
export function applyPatches(target) {
  const f = join(target, "migration", "patches", "index.json");
  if (!existsSync(f)) return { applied: [], refused: [], note: "no patches" };
  const applied = [], refused = [];
  for (const p of JSON.parse(readFileSync(f, "utf8"))) {
    const abs = join(target, p.file);
    const cur = existsSync(abs) ? readFileSync(abs, "utf8") : "";
    if (hash(cur) !== p.baseHash) { refused.push(`${p.file}: changed since the patch was made; re-run generate`); continue; }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, readFileSync(join(target, "migration", "patches", `${p.file.replace(/[\\/]/g, "_")}.patched`), "utf8"));
    applied.push(p.file);
  }
  return { applied, refused };
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
