// The full-mode suites and every time limit around them, in one place, so the limits nest strictly:
//   suite cap < suite test timeout < lane timeout < full-suites test timeout < --test-timeout < runner cap
//   install caps + runner cap < CI step limit < CI job limit   (.github/workflows/ci.yml, docs/ci.md)
// A suite that hangs is therefore killed and named by plugin-suites.mjs long before any outer limit fires.
export const MIN = 60 * 1000;

// Lane 0 is the long e2e suite alone; lane 1 runs the others one after the other. Caps in minutes (about 1.3x the
// expected time on a 2-vCPU runner; the laptop figures are in docs/ci.md).
export const FULL_SUITES = [
  { lane: 0, name: "test-port e2e: extract, generate, tsc, run, mutation, update, layered, BDD", file: "e2e.mjs", minutes: 50 },
  { lane: 1, name: "test-port style2: second fixture style, Blueprint A and B, mutation sample (every check with PLUGIN_TESTS_DEPTH=deep)", file: "style2.mjs", minutes: 30 },
  { lane: 1, name: "test-port constructs: unsupported Tosca constructs end as failing tests, Keep or reported gaps", file: "constructs.mjs", minutes: 5 },
  { lane: 1, name: "test-port existing: five existing projects, patches (version floor 1.44.1 only with --floor)", file: "existing.mjs", minutes: 8 },
  { lane: 1, name: "test-port pool: account pools and CI shards on the Pega layer", file: "pool.mjs", minutes: 5 },
  { lane: 1, name: "test-port ci-proof: both blueprints build with their generated CI pipeline", file: "ci-proof.mjs", minutes: 6 },
];

export const LANES = [...new Set(FULL_SUITES.map((s) => s.lane))].sort().map((l) => FULL_SUITES.filter((s) => s.lane === l));
// A lane runs its suites one after the other (each suite test gets its cap + 1 minute; 3 minutes of slack).
export const laneTimeoutMin = (suites) => suites.reduce((n, s) => n + s.minutes + 1, 0) + 3;
// The lanes run at the same time, so the parent test needs the longest lane plus slack.
export const FULL_TEST_TIMEOUT_MIN = Math.max(...LANES.map(laneTimeoutMin)) + 4;
export const LIGHT_SUITE_MIN = 4;
// Node's --test-timeout applies to every test that sets no timeout of its own.
export const TEST_TIMEOUT_MIN = (full) => (full ? FULL_TEST_TIMEOUT_MIN + 5 : LIGHT_SUITE_MIN + 6);
// The runner kills the whole process group when this passes.
export const RUNNER_CAP_MIN = (full) => (full ? TEST_TIMEOUT_MIN(true) + 5 : 12);
export const NPM_CI_CAP_MIN = 5;
export const BROWSER_INSTALL_CAP_MIN = 8;
// What the CI step needs at least (install + run); the workflow's timeout-minutes must be larger.
export const STEP_NEEDS_MIN = (full) => (full ? NPM_CI_CAP_MIN + BROWSER_INSTALL_CAP_MIN + RUNNER_CAP_MIN(true) : RUNNER_CAP_MIN(false));

// Sanity: the chain must nest; a wrong edit fails here instead of in CI.
for (const lane of LANES) {
  for (const s of lane) {
    if (!(s.minutes + 1 < laneTimeoutMin(lane) && laneTimeoutMin(lane) < FULL_TEST_TIMEOUT_MIN)) throw new Error(`limits do not nest for ${s.file}`);
  }
}
if (!(FULL_TEST_TIMEOUT_MIN < TEST_TIMEOUT_MIN(true) && TEST_TIMEOUT_MIN(true) < RUNNER_CAP_MIN(true))) throw new Error("full-mode limits do not nest");
if (!(LIGHT_SUITE_MIN + 1 < TEST_TIMEOUT_MIN(false) && TEST_TIMEOUT_MIN(false) < RUNNER_CAP_MIN(false))) throw new Error("light-mode limits do not nest");
