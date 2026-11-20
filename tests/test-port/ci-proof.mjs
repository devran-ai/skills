#!/usr/bin/env node
// CI proof projects (M6) from the fictional fixture (mock Tosca workspace + tiny loan app): Blueprint A and Blueprint B,
// each generated with the GitHub Actions pipeline exactly as t2p generates it. The only additions are the fixture app
// itself (ci/) and a Playwright webServer entry that starts it: the app under test is part of the fixture, a client's
// Pega environment needs neither. Each project must carry its pipeline files, type-check, list its tests and run green
// against the fixture app (Blueprint A: Playwright directly; Blueprint B: bddgen first).
// Usage: node ci-proof.mjs --node-modules <dir with @playwright/test, typescript and playwright-bdd>
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWork } from "./fixtures/tmp.mjs";
import { workspace } from "./fixtures/workspace.mjs";
import { startMockMcp } from "./fixtures/mock-mcp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLI = join(HERE, "..", "..", "plugins", "test-port", "scripts", "t2p.mjs");
const nmArg = process.argv[process.argv.indexOf("--node-modules") + 1];
const nm = nmArg ? resolve(nmArg) : null;
if (!nm || !existsSync(join(nm, "@playwright", "test")) || !existsSync(join(nm, "playwright-bdd"))) { console.error("usage: node ci-proof.mjs --node-modules <dir with @playwright/test, typescript and playwright-bdd>"); process.exit(2); }
const work = makeWork("t2p-ci-proof-");
const TOKEN = "TEST-TOKEN-not-real";
const results = [];
const check = (name, ok, detail = "") => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"} [${Math.round(performance.now() / 1000)}s] ${name}${!ok && detail ? ` [${String(detail).slice(0, 600)}]` : ""}`); };
const exec = (args, cwd, env = {}) => new Promise((done) => {
  const c = spawn(process.execPath, args, { cwd, env: { ...process.env, MCP_LOCAL_AUTH_TOKEN: TOKEN, ...env } });
  let out = "";
  c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d));
  c.on("close", (code) => done({ code, out }));
});
const t2p = (args) => exec([CLI, ...args], process.cwd());
const freePort = () => new Promise((ok) => { const s = createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => ok(p)); }); });

const PORT = await freePort();
const mock = await startMockMcp({ ws: workspace({ appUrl: `http://127.0.0.1:${PORT}` }), token: TOKEN });
const snap = join(work, "snapshot");
let r;
try {
  r = await t2p(["extract", "--snapshot", snap, "--url", mock.url, "--pace", "0"]);
} finally { mock.server.close(); }
check("ci-proof: extract the fixture workspace", r.code === 0, r.out.slice(-600));

for (const [dir, architecture] of [["a", "A"], ["b", "B"]]) {
  const target = join(work, dir);
  mkdirSync(join(target, "migration"), { recursive: true });
  // The conditional TestCase is unresolved on purpose in the fixture (it fails visibly): excluded, as an owner would decide.
  const plan = { format: 1, projectName: `t2p-ci-proof-${dir}`, architecture, ci: "github-actions", environment: "ci", mutationBudget: "risk", exclude: ["TCC"], decisions: [{ decision: "Architecture", value: architecture, how: "proof", source: "M6" }] };
  writeFileSync(join(target, "migration", "plan.json"), JSON.stringify(plan, null, 2));
  r = await t2p(["generate", "--snapshot", snap, "--target", target, "--plan", join(target, "migration", "plan.json")]);
  check(`blueprint ${architecture}: generate with the plan (pipeline: github-actions)`, r.code === 0, r.out.slice(-600));
  const wf = join(target, ".github", "workflows", "e2e.yml");
  const wfText = existsSync(wf) ? readFileSync(wf, "utf8") : "";
  check(`blueprint ${architecture}: the generated pipeline has its stages (secret scan, check, shard slice, pinned image) and a dependabot canary`, /scan-secrets/.test(wfText) && /npm run check/.test(wfText) && /T2P_SHARD/.test(wfText) && /mcr\.microsoft\.com\/playwright:v[\d.]+-/.test(wfText) && existsSync(join(target, ".github", "dependabot.yml")), wfText.slice(0, 300));
  mkdirSync(join(target, "ci"), { recursive: true });
  copyFileSync(join(HERE, "fixtures", "app.mjs"), join(target, "ci", "fixture-app.mjs"));
  writeFileSync(join(target, "ci", "serve.mjs"), `// Fixture only: the tiny loan app the fictional Tosca workspace tests.\nimport { startApp } from './fixture-app.mjs';\nawait startApp({ port: ${PORT} });\n`);
  const cfg = join(target, "playwright.config.ts");
  const cfgText = readFileSync(cfg, "utf8");
  writeFileSync(cfg, cfgText.replace("export default defineConfig({\n", `export default defineConfig({\n  // Fixture only: starts the app under test (a client's Pega environment is already running).\n  webServer: { command: 'node ci/serve.mjs', url: 'http://127.0.0.1:${PORT}/login.html', reuseExistingServer: !ci },\n`));
  check(`blueprint ${architecture}: the webServer entry was added to the generated config`, readFileSync(cfg, "utf8").includes("webServer"), cfgText.slice(0, 300));
  writeFileSync(join(target, ".gitignore"), ["node_modules/", "test-results/", "playwright-report/", "blob-report/", ".features-gen/", ".env", ""].join("\n"));
  symlinkSync(nm, join(target, "node_modules"), process.platform === "win32" ? "junction" : "dir");

  r = await exec([join(nm, "typescript", "bin", "tsc"), "--noEmit"], target);
  check(`blueprint ${architecture}: tsc --noEmit on the generated project`, r.code === 0, r.out);
  // Blueprint B: the feature files become specs first.
  if (architecture === "B") {
    r = await exec([join(nm, "playwright-bdd", "dist", "cli", "index.js")], target);
    check("blueprint B: bddgen turns the generated features into specs", r.code === 0, r.out);
  }
  const pw = join(nm, "@playwright", "test", "cli.js");
  r = await exec([pw, "test", "--list"], target, { CI: "" });
  const listed = Number(/Total: (\d+) tests?/.exec(r.out)?.[1] ?? 0);
  check(`blueprint ${architecture}: playwright lists the generated tests`, r.code === 0 && listed >= 4, `${listed} listed; ${r.out.slice(-400)}`);
  r = await exec([pw, "test", "--reporter=list"], target, { CI: "1", PW_TEST_HTML_REPORT_OPEN: "never", T2P_SECRET_PASSWORD: "s3cret-demo" });
  check(`blueprint ${architecture}: the generated tests run green against the fixture app (webServer started by the config)`, r.code === 0 && /\d+ passed/.test(r.out) && !/\d+ failed/.test(r.out), r.out.slice(-800));
}
console.log(`\nwork dir: ${work}\n${results.filter(Boolean).length} passed, ${results.filter((x) => !x).length} failed`);
process.exit(results.every(Boolean) ? 0 : 1);
