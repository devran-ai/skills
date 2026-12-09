#!/usr/bin/env node
// Behaviour evals for the aidd-orchestrator plugin, run with `claude plugin eval`.
//
//   node tests/aidd-orchestrator/run-evals.mjs [--ref <git ref>] [--case <glob>] [--tag <tag>] [--runs <n>]
//        [--model <model>] [--max-cost-usd <usd>] [--concurrency <n>] [--out <dir>]
//
// The eval cases live here, not in the plugin, so they never ship in the plugin ZIP. This script copies the plugin
// (from the working tree, or from --ref via git archive) into a temp folder, puts evals/ next to it, runs
// `claude plugin eval` on that copy, and writes summary.md with pass^k per case: a case counts only when every one
// of its k runs passed every grader. The same cases against an older --ref give the comparison between versions.
//
// Every run is a real Claude Code session on your own credentials and costs money; scaffold scripts run as you.
// Not part of the unit tests or CI. Exit: 0 all cases pass^k, 1 some case failed, 2 usage or harness error.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
const PLUGIN = "plugins/aidd-orchestrator";

const opts = { ref: null, case: null, tag: null, runs: null, model: "sonnet", maxCost: "40", concurrency: "2", out: null };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const key = { "--ref": "ref", "--case": "case", "--tag": "tag", "--runs": "runs", "--model": "model",
    "--max-cost-usd": "maxCost", "--concurrency": "concurrency", "--out": "out" }[argv[i]];
  if (!key || argv[i + 1] === undefined) { console.error(`usage error at ${argv[i]}`); process.exit(2); }
  opts[key] = argv[++i];
}

const label = opts.ref ? opts.ref.replace(/[^\w.-]+/g, "_") : "worktree";
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const out = resolve(opts.out ?? join(HERE, "results", `${stamp}-${label}`));
mkdirSync(out, { recursive: true });

const tmp = mkdtempSync(join(tmpdir(), "aidd-evals-"));
const pluginCopy = join(tmp, "aidd-orchestrator");
try {
  if (opts.ref) {
    const tar = join(tmp, "plugin.tar");
    const a = spawnSync("git", ["-C", ROOT, "archive", "--format=tar", "-o", tar, opts.ref, PLUGIN], { encoding: "utf8" });
    if (a.status !== 0) throw new Error(`git archive ${opts.ref}: ${a.stderr}`);
    const x = spawnSync("tar", ["-xf", tar, "-C", tmp], { encoding: "utf8" });
    if (x.status !== 0) throw new Error(`tar: ${x.stderr}`);
    cpSync(join(tmp, PLUGIN), pluginCopy, { recursive: true });
  } else {
    cpSync(join(ROOT, PLUGIN), pluginCopy, { recursive: true });
  }
  cpSync(join(HERE, "evals"), join(pluginCopy, "evals"), { recursive: true });

  const version = JSON.parse(readFileSync(join(pluginCopy, ".claude-plugin", "plugin.json"), "utf8")).version;
  const skillVersion = /version:\s*"([^"]+)"/.exec(readFileSync(join(pluginCopy, "skills", "aidd-orchestrator", "SKILL.md"), "utf8"))?.[1];
  console.log(`aidd evals: plugin ${version} (skill ${skillVersion}) from ${opts.ref ?? "the working tree"}; results in ${out}`);

  const args = ["plugin", "eval", pluginCopy, "--ablation", "none", "--scaffold", "--trust-plugin",
    "--allow-tools", "Bash", "Edit", "Write", "--no-publish", "--threshold", "1",
    "--model", opts.model, "--max-cost-usd", opts.maxCost, "-j", opts.concurrency,
    "--output-dir", out, "--json", join(out, "result.json"), "--report", join(out, "report.html")];
  if (opts.case) args.push("--case", opts.case);
  if (opts.tag) args.push("--tag", opts.tag);
  if (opts.runs) args.push("--runs", opts.runs);
  const r = spawnSync("claude", args, { stdio: "inherit", cwd: tmp });
  if (!existsSync(join(out, "result.json"))) throw new Error(`claude plugin eval wrote no result (exit ${r.status})`);

  const result = JSON.parse(readFileSync(join(out, "result.json"), "utf8"));
  if (!result.cases?.length) throw new Error("no eval cases ran (check --case / --tag)");
  const rows = result.cases.map((c) => {
    const runs = c.arms?.with ?? [];
    const passed = runs.filter((x) => x.passed).length;
    const failing = [...new Set(runs.flatMap((x) => (x.graders ?? []).filter((g) => !g.passed && g.scored !== false).map((g) => g.name)))];
    const errors = [...new Set(runs.map((x) => x.error).filter(Boolean))];
    const cost = runs.reduce((s, x) => s + (x.costUsd ?? 0), 0);
    return { name: c.name, k: runs.length, passed, score: c.aggregates?.score ?? 0, cost, failing, errors };
  });
  const lines = [
    `# aidd-orchestrator evals: plugin ${version} (skill ${skillVersion})`,
    "",
    `Source: ${opts.ref ?? "working tree"}. Orchestrator model: ${opts.model}. Claude Code ${result.claudeVersion ?? "?"}.` +
      (result.partial ? ` PARTIAL: ${result.partialReason}.` : ""),
    "",
    "| Case | pass^k | Runs passed | Mean score | Cost (USD) | Failing graders |",
    "|---|---|---|---|---|---|",
    ...rows.map((x) => `| ${x.name} | ${x.k && x.passed === x.k ? "yes" : "no"} | ${x.passed}/${x.k} | ${x.score.toFixed(2)} | ${x.cost.toFixed(2)} | ${[...x.failing, ...x.errors.map((e) => `error: ${e}`)].join(", ") || "none"} |`),
    "",
    `Total cost: ${rows.reduce((s, x) => s + x.cost, 0).toFixed(2)} USD (agent runs; judge calls included where the harness reports them).`,
    "",
  ];
  writeFileSync(join(out, "summary.md"), lines.join("\n"));
  console.log("\n" + lines.join("\n"));
  process.exitCode = rows.every((x) => x.k && x.passed === x.k) && !result.partial ? 0 : 1;
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 2;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
