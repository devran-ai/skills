// Where the generated code lives in a target. A new project uses the plain layout (src/, tests/, features/, steps/);
// an existing project (M7) uses the places detect-target chose (for example src/tosca/ and e2e/tosca/). Every
// command reads the layout from the ledger, so verify, compare and the BDD expansion work in both.
import { existsSync, readFileSync } from "node:fs";
import { join, dirname, relative, posix } from "node:path";

export const PLAIN = { existing: false, srcRoot: "src", testsRoot: "tests", featuresRoot: "features", stepsRoot: "steps", scriptsRoot: "scripts", configRoot: "config", tsconfig: "tsconfig.json", projects: null };

export function layoutOf(target) {
  const f = join(target, "migration", "ledger.json");
  if (!existsSync(f)) return { ...PLAIN };
  try { return { ...PLAIN, ...(JSON.parse(readFileSync(f, "utf8")).layout ?? {}) }; } catch { return { ...PLAIN }; }
}
export const dirs = (target, l = layoutOf(target)) => ({
  tests: join(target, l.testsRoot), src: join(target, l.srcRoot), flows: join(target, l.srcRoot, "flows"), support: join(target, l.srcRoot, "support"),
  features: join(target, l.featuresRoot), steps: join(target, l.stepsRoot), config: join(target, l.configRoot ?? "config"),
});

// An existing-project layout from a detect-target profile.
export function existingLayout(profile) {
  const t = profile.layout.testsRoot;
  return { existing: true, srcRoot: profile.layout.srcRoot, testsRoot: t, featuresRoot: `${t}/features`, stepsRoot: `${t}/steps`, scriptsRoot: `${profile.layout.srcRoot}/scripts`, configRoot: `${profile.layout.srcRoot}/config`, tsconfig: "tsconfig.tosca.json", fixtureBase: profile.layout.fixtureBase, projects: null };
}

// Where a file of the plain layout goes in this layout ("src/screens/x.ts" -> "src/tosca/screens/x.ts").
export function relocate(rel, l) {
  if (!l.existing) return rel;
  const r = rel.replace(/\\/g, "/");
  if (r.startsWith("src/")) return `${l.srcRoot}/${r.slice(4)}`;
  if (r.startsWith("tests/")) return `${l.testsRoot}/${r.slice(6)}`;
  if (r.startsWith("features/")) return `${l.featuresRoot}/${r.slice(9)}`;
  if (r.startsWith("steps/")) return `${l.stepsRoot}/${r.slice(6)}`;
  if (r.startsWith("scripts/")) return `${l.scriptsRoot}/${r.slice(8)}`;
  if (r.startsWith("config/")) return `${l.configRoot}/${r.slice(7)}`;
  if (r.startsWith("docs/")) return `${l.srcRoot}/docs/${r.slice(5)}`;
  return r;
}

// Rewrite the relative imports of a relocated file so they point at the relocated files again.
export function rewriteImports(content, oldRel, newRel, oldRels, l) {
  const known = new Set(oldRels.map((x) => x.replace(/\\/g, "/")));
  const fix = (spec) => {
    if (!spec.startsWith(".")) return spec;
    const target = posix.normalize(posix.join(posix.dirname(oldRel), spec));
    const hit = [target, `${target}.ts`, `${target}.mjs`, `${target}/index.ts`].find((x) => known.has(x));
    if (!hit) return spec;
    const ext = hit.endsWith(".mjs") && !spec.endsWith(".mjs") ? "" : "";
    const moved = relocate(hit, l).replace(/\.ts$/, spec.endsWith(".ts") ? ".ts" : "");
    let out = posix.relative(posix.dirname(newRel), moved) + ext;
    if (!out.startsWith(".")) out = `./${out}`;
    return out;
  };
  return content.replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(['"])(\.[^'"]+)\2/g, (m, pre, q, spec) => `${pre}${q}${fix(spec)}${q}`);
}
export const relFrom = (from, to) => { let r = relative(dirname(from), to).replace(/\\/g, "/"); if (!r.startsWith(".")) r = `./${r}`; return r; };
